import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, CircleAlert, Clock3, ExternalLink, GraduationCap, ImagePlus, LibraryBig, LockKeyhole, Plus, Rocket, Sparkles, UsersRound, X } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import { ApiRequestError, apiRequest } from '../../../services/apiClient'

type LearningStep = {
  id: string; position: number; title: string; description: string; outcome: string; resourceUrl: string | null
  estimatedMinutes: number; projectRequired: boolean
}
type LearningSubmission = { id: string; stepId: string; title: string; description: string; projectUrl: string | null; postId: string | null; submittedAt: string }
type LearningEnrollment = { id: string; currentLevel: TrackLevel; weeklyHours: number; goal: string | null; startedAt: string; completedAt: string | null; progress: { stepId: string; completedAt: string }[]; studies: { stepId: string; studiedAt: string }[]; submissions: LearningSubmission[] }
type TrackLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
type LearningTrack = {
  id: string; slug: string; title: string; description: string; category: string; level: TrackLevel; durationWeeks: number
  isPublished: boolean; enrolledCount: number; steps: LearningStep[]; enrollment: LearningEnrollment | null
}
type LevelSummary = { number: number; title: string; minXp: number; totalXp: number; progress: number; nextLevel: { number: number; title: string; minXp: number } | null }
type RecentXp = { id: string; action: 'STEP_COMPLETED' | 'PROJECT_SUBMITTED'; points: number; createdAt: string }
type LearningResource = { id: string; title: string; author: string | null; description: string; category: string; level: TrackLevel | null; url: string; coverImageUrl: string | null; isPublished: boolean }
type SuggestedEvent = { id: string; title: string; description: string; category: string; startsAt: string; imageUrl: string | null; location: string | null; meetingUrl: string | null }
type LearningHome = { level: LevelSummary; tracks: LearningTrack[]; recentXp: RecentXp[]; resources: LearningResource[]; suggestedEvents: SuggestedEvent[] }
type Peer = { id: string; username: string; fullName: string; photoUrl: string | null; professionalArea: string | null; completedSteps: number; difference: number }
type TrackStepDraft = { title: string; description: string; outcome: string; estimatedMinutes: number; projectRequired: boolean }
type ConnectionState = { type: 'RECEIVED' | 'PENDING' | 'CONNECTED' } | null

const levelLabels: Record<TrackLevel, string> = { BEGINNER: 'Iniciante', INTERMEDIATE: 'Intermédio', ADVANCED: 'Avançado' }
const initialTrackStep: TrackStepDraft = { title: '', description: '', outcome: '', estimatedMinutes: 60, projectRequired: false }

function errorText(error: unknown) {
  return error instanceof ApiRequestError ? error.message : 'Não foi possível concluir esta acção. Tenta novamente.'
}

function minutesLabel(value: number) {
  if (value < 60) return `${value} min`
  const hours = Math.floor(value / 60)
  const minutes = value % 60
  return minutes ? `${hours} h ${minutes} min` : `${hours} h`
}

async function prepareResourceCover(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Escolhe uma imagem JPEG, PNG ou WebP.')
  if (file.size > 8 * 1024 * 1024) throw new Error('A imagem deve ter menos de 8 MB antes da compressão.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) { bitmap.close(); throw new Error('Não foi possível preparar a capa.') }
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  for (const quality of [0.85, 0.75, 0.65, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size > 1024 * 1024) continue
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Não foi possível ler a capa.'))
      reader.onerror = () => reject(new Error('Não foi possível ler a capa.'))
      reader.readAsDataURL(blob)
    })
  }
  throw new Error('Não foi possível comprimir a capa para 1 MB.')
}

export default function LearningSection({ user, connectionState, onConnect, onOpenConnections, onOpenEvents, connecting }: {
  user: AuthUser
  connectionState: (username: string) => ConnectionState
  onConnect: (username: string) => Promise<boolean>
  onOpenConnections: () => void
  onOpenEvents: () => void
  connecting: boolean
}) {
  const [learning, setLearning] = useState<LearningHome | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [peers, setPeers] = useState<Peer[]>([])
  const [peersLoading, setPeersLoading] = useState(false)
  const [submissionStepId, setSubmissionStepId] = useState('')
  const [projectTitle, setProjectTitle] = useState('')
  const [projectDescription, setProjectDescription] = useState('')
  const [projectUrl, setProjectUrl] = useState('')
  const [publishToFeed, setPublishToFeed] = useState(true)
  const [weeklyHours, setWeeklyHours] = useState(3)
  const [currentLevel, setCurrentLevel] = useState<TrackLevel>('BEGINNER')
  const [learningGoal, setLearningGoal] = useState('')
  const [trackTitle, setTrackTitle] = useState('')
  const [trackDescription, setTrackDescription] = useState('')
  const [trackCategory, setTrackCategory] = useState('')
  const [trackLevel, setTrackLevel] = useState<TrackLevel>('BEGINNER')
  const [trackWeeks, setTrackWeeks] = useState(4)
  const [trackSteps, setTrackSteps] = useState<TrackStepDraft[]>([{ ...initialTrackStep }, { ...initialTrackStep }])
  const [levelFilter, setLevelFilter] = useState<TrackLevel>('BEGINNER')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [resourceTitle, setResourceTitle] = useState('')
  const [resourceAuthor, setResourceAuthor] = useState('')
  const [resourceDescription, setResourceDescription] = useState('')
  const [resourceCategory, setResourceCategory] = useState('Programação')
  const [resourceLevel, setResourceLevel] = useState<TrackLevel | ''>('BEGINNER')
  const [resourceUrl, setResourceUrl] = useState('')
  const [resourceCoverData, setResourceCoverData] = useState('')
  const [resourceCoverError, setResourceCoverError] = useState('')
  const [preparingResourceCover, setPreparingResourceCover] = useState(false)

  const refresh = useCallback(async () => {
    const { data } = await apiRequest<LearningHome>('/learning')
    setLearning(data)
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    void apiRequest<LearningHome>('/learning').then(({ data }) => { if (active) setLearning(data) })
      .catch((cause: unknown) => { if (active) setError(errorText(cause)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const selectedTrack = useMemo(() => learning?.tracks.find((track) => track.id === selectedId) ?? null, [learning, selectedId])
  const categories = useMemo(() => [...new Set(learning?.tracks.map((track) => track.category) ?? [])].sort((a, b) => a.localeCompare(b, 'pt')), [learning])
  const visibleTracks = useMemo(() => (learning?.tracks ?? []).filter((track) => track.level === levelFilter && (!categoryFilter || track.category === categoryFilter))
    .sort((a, b) => Number(b.slug === 'logica-de-programacao-iniciante') - Number(a.slug === 'logica-de-programacao-iniciante') || a.title.localeCompare(b.title, 'pt')), [learning, levelFilter, categoryFilter])
  const visibleResources = (learning?.resources ?? []).filter((resource) => (user.role === 'ADMIN' || resource.isPublished) && (!categoryFilter || resource.category === categoryFilter) && (!resource.level || resource.level === levelFilter))
  useEffect(() => {
    if (!selectedTrack?.enrollment) { setPeers([]); return }
    let active = true
    setPeersLoading(true)
    void apiRequest<{ peers: Peer[] }>(`/learning/tracks/${selectedTrack.id}/peers`)
      .then(({ data }) => { if (active) setPeers(data.peers) })
      .catch(() => { if (active) setPeers([]) })
      .finally(() => { if (active) setPeersLoading(false) })
    return () => { active = false }
  }, [selectedTrack?.id, selectedTrack?.enrollment?.id])

  const runAction = async (key: string, action: () => Promise<unknown>) => {
    setBusy(key)
    setError('')
    try { await action(); await refresh() }
    catch (cause) { setError(errorText(cause)) }
    finally { setBusy('') }
  }

  const enroll = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedTrack) return
    await runAction(`enroll-${selectedTrack.id}`, () => apiRequest(`/learning/tracks/${selectedTrack.id}/enroll`, {
      method: 'POST', body: JSON.stringify({ weeklyHours, currentLevel, goal: learningGoal || undefined }),
    }))
  }
  const completeStep = (step: LearningStep) => {
    if (!selectedTrack) return
    return runAction(`step-${step.id}`, () => apiRequest(`/learning/steps/${step.id}/complete`, { method: 'POST' }))
  }

  const markStepStudied = (step: LearningStep, studied: boolean) => {
    if (!selectedTrack) return
    return runAction(`study-${step.id}`, () => apiRequest(`/learning/steps/${step.id}/study`, { method: 'PATCH', body: JSON.stringify({ studied }) }))
  }

  const openSubmission = (step: LearningStep) => {
    setSubmissionStepId(step.id)
    setProjectTitle(step.title)
    setProjectDescription('')
    setProjectUrl('')
    setPublishToFeed(true)
  }

  const submitProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!submissionStepId) return
    setBusy(`submit-${submissionStepId}`)
    setError('')
    try {
      await apiRequest(`/learning/steps/${submissionStepId}/submissions`, {
        method: 'POST',
        body: JSON.stringify({ title: projectTitle, description: projectDescription, projectUrl: projectUrl || undefined, publishToFeed }),
      })
      setSubmissionStepId('')
      await refresh()
    } catch (cause) { setError(errorText(cause)) }
    finally { setBusy('') }
  }

  const saveTrack = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy('create-track')
    setError('')
    try {
      const { data } = await apiRequest<{ track: LearningTrack }>('/learning/tracks', {
        method: 'POST',
        body: JSON.stringify({ title: trackTitle, description: trackDescription, category: trackCategory, level: trackLevel, durationWeeks: trackWeeks, steps: trackSteps }),
      })
      setTrackTitle(''); setTrackDescription(''); setTrackCategory(''); setTrackLevel('BEGINNER'); setTrackWeeks(4)
      setTrackSteps([{ ...initialTrackStep }, { ...initialTrackStep }])
      await refresh()
      setSelectedId(data.track.id)
    } catch (cause) { setError(errorText(cause)) }
    finally { setBusy('') }
  }

  const saveResource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy('create-resource')
    setError('')
    try {
      await apiRequest('/learning/resources', {
        method: 'POST',
        body: JSON.stringify({ title: resourceTitle, author: resourceAuthor || undefined, description: resourceDescription, category: resourceCategory, level: resourceLevel || undefined, url: resourceUrl, coverData: resourceCoverData || undefined }),
      })
      setResourceTitle(''); setResourceAuthor(''); setResourceDescription(''); setResourceUrl('')
      setResourceCoverData(''); setResourceCoverError('')
      await refresh()
    } catch (cause) { setError(errorText(cause)) }
    finally { setBusy('') }
  }

  const togglePublished = (track: LearningTrack) => runAction(`publish-${track.id}`, () => apiRequest(`/learning/tracks/${track.id}`, {
    method: 'PATCH', body: JSON.stringify({ isPublished: !track.isPublished }),
  }))

  const level = learning?.level
  const completedCount = selectedTrack?.enrollment?.progress.length ?? 0
  const progressPercent = selectedTrack?.steps.length ? Math.round((completedCount / selectedTrack.steps.length) * 100) : 0

  return <section className="learning-page" aria-labelledby="learning-title">
    <header className="learning-heading">
      <div><span className="welcome-kicker">APRENDE, PRATICA, PARTILHA</span><h1 id="learning-title">A tua aprendizagem</h1><p>Escolhe uma trilha, avança ao teu ritmo e transforma o que aprendes em projectos.</p></div>
      {level && <aside className="learning-xp-card" aria-label={`Nível ${level.number}: ${level.title}`}>
        <span className="learning-xp-icon"><GraduationCap size={19} /></span>
        <div className="learning-xp-info"><div><strong>Nível {level.number} · {level.title}</strong><span>{level.totalXp} XP</span></div>
          <div className="learning-xp-meter"><span style={{ width: `${level.progress}%` }} /></div>
          <small>{level.nextLevel ? `${level.nextLevel.minXp - level.totalXp} XP para ${level.nextLevel.title}` : 'Nível máximo alcançado'}</small>
        </div>
      </aside>}
    </header>

    {error && <div className="learning-error" role="alert"><CircleAlert size={17} />{error}</div>}
    {loading ? <div className="learning-empty" role="status">A carregar as trilhas…</div> : selectedTrack ? <>
      <button className="learning-back" onClick={() => setSelectedId('')}><ArrowLeft size={15} /> Todas as trilhas</button>
      <article className="learning-track-detail">
        <header className="learning-detail-heading">
          <div><div className="learning-tags"><span>{selectedTrack.category}</span><span>{levelLabels[selectedTrack.level]}</span><span><Clock3 size={13} /> {selectedTrack.durationWeeks} semanas</span>{!selectedTrack.isPublished && <span className="learning-draft-tag">Rascunho</span>}</div>
            <h2>{selectedTrack.title}</h2><p>{selectedTrack.description}</p>
          </div>
          {user.role === 'ADMIN' && <button className="learning-admin-toggle" disabled={busy === `publish-${selectedTrack.id}`} onClick={() => void togglePublished(selectedTrack)}>{selectedTrack.isPublished ? 'Retirar da comunidade' : 'Publicar trilha'}</button>}
        </header>

        {!selectedTrack.enrollment ? <form className="learning-start-form" onSubmit={(event) => void enroll(event)}><div className="learning-start-copy"><strong>Vamos ajustar o plano ao teu ritmo.</strong><p>O percurso mantém as mesmas etapas; estimamos a duração pelo tempo que podes dedicar.</p></div><div className="learning-start-fields"><label>Nível actual<select value={currentLevel} onChange={(event) => setCurrentLevel(event.target.value as TrackLevel)}>{Object.entries(levelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Horas de estudo por semana<select value={weeklyHours} onChange={(event) => setWeeklyHours(Number(event.target.value))}>{[1, 2, 3, 4, 6, 8, 10].map((hours) => <option key={hours} value={hours}>{hours} {hours === 1 ? 'hora' : 'horas'}</option>)}</select></label><label className="learning-goal-field">O teu objectivo <span>Opcional</span><input maxLength={500} value={learningGoal} onChange={(event) => setLearningGoal(event.target.value)} placeholder="Ex.: criar o meu primeiro portfólio" /></label></div><div className="learning-start-footer"><small>Duração estimada: {Math.max(1, Math.ceil(selectedTrack.steps.reduce((sum, step) => sum + step.estimatedMinutes, 0) / (weeklyHours * 60)))} semanas</small><button className="learning-primary" disabled={busy === `enroll-${selectedTrack.id}`}>{busy === `enroll-${selectedTrack.id}` ? 'A iniciar…' : 'Começar trilha'} <ArrowRight size={16} /></button></div></form> : <div className="learning-progress-panel"><div><strong>{selectedTrack.enrollment.completedAt ? 'Trilha concluída' : `${completedCount} de ${selectedTrack.steps.length} etapas concluídas`}</strong><span>{progressPercent}%</span></div><div className="learning-progress-meter"><span style={{ width: `${progressPercent}%` }} /></div><small>O teu progresso fica guardado na tua conta. Plano: {selectedTrack.enrollment.weeklyHours} h/semana · Nível {levelLabels[selectedTrack.enrollment.currentLevel]}{selectedTrack.enrollment.goal ? ` · Objectivo: ${selectedTrack.enrollment.goal}` : ''}</small></div>}

        <div className="learning-steps">
          <div className="learning-section-title"><div><span className="welcome-kicker">O PERCURSO</span><h3>Etapas da trilha</h3></div><span>{selectedTrack.steps.length} etapas</span></div>
          {selectedTrack.steps.map((step, index) => {
            const done = Boolean(selectedTrack.enrollment?.progress.some((item) => item.stepId === step.id))
            const studied = done || Boolean((selectedTrack.enrollment?.studies ?? []).some((item) => item.stepId === step.id))
            const canStart = selectedTrack.steps.slice(0, index).every((previous) => selectedTrack.enrollment?.progress.some((item) => item.stepId === previous.id))
            const submission = selectedTrack.enrollment?.submissions.find((item) => item.stepId === step.id)
            const isOpen = submissionStepId === step.id
            return <article className={`learning-step ${done ? 'is-complete' : ''}`} key={step.id}>
              <span className="learning-step-number">{done ? <Check size={16} /> : String(step.position).padStart(2, '0')}</span>
              <div className="learning-step-main"><div className="learning-step-title-row"><h4>{step.title}</h4>{step.projectRequired && <span className="learning-project-tag"><Rocket size={12} /> Projecto prático</span>}</div>
                <p>{step.description}</p><div className="learning-step-meta"><span><Clock3 size={13} /> {minutesLabel(step.estimatedMinutes)}</span><span>{step.outcome}</span></div>
                {step.resourceUrl && <a className="learning-resource" href={step.resourceUrl} target="_blank" rel="noreferrer">Abrir recurso <ExternalLink size={13} /></a>}
                {submission && <div className="learning-submission"><strong>Entrega: {submission.title}</strong><p>{submission.description}</p>{submission.projectUrl && <a href={submission.projectUrl} target="_blank" rel="noreferrer">Ver projecto <ExternalLink size={13} /></a>}{submission.postId && <a href={`#/app?post=${encodeURIComponent(submission.postId)}`}>Publicado no feed <ArrowRight size={13} /></a>}</div>}
                {isOpen && <form className="learning-submission-form" onSubmit={(event) => void submitProject(event)}>
                  <label>Título do projecto<input required minLength={3} maxLength={160} value={projectTitle} onChange={(event) => setProjectTitle(event.target.value)} /></label>
                  <label>O que construíste?<textarea required minLength={10} maxLength={2000} value={projectDescription} onChange={(event) => setProjectDescription(event.target.value)} placeholder="Conta o que fizeste e o que aprendeste." /></label>
                  <label>Link do projecto <span>Opcional</span><input type="url" value={projectUrl} onChange={(event) => setProjectUrl(event.target.value)} placeholder="https://…" /></label>
                  <label className="learning-publish-choice"><input type="checkbox" checked={publishToFeed} onChange={(event) => setPublishToFeed(event.target.checked)} /> Publicar também no feed da comunidade</label>
                  <div className="learning-form-actions"><button type="button" className="learning-secondary" onClick={() => setSubmissionStepId('')}>Cancelar</button><button className="learning-primary" disabled={busy === `submit-${step.id}`}>{busy === `submit-${step.id}` ? 'A guardar…' : 'Entregar projecto'}</button></div>
                </form>}
              </div>
              {selectedTrack.enrollment && !done && <div className="learning-step-actions"><button type="button" className={`learning-study-toggle ${studied ? 'is-studied' : ''}`} aria-pressed={studied} disabled={Boolean(busy)} onClick={() => void markStepStudied(step, !studied)}>{busy === `study-${step.id}` ? 'A guardar…' : studied ? <><Check size={13} /> Estudado</> : 'Marcar estudado'}</button>{!canStart ? <span className="learning-locked-step">Conclui a etapa anterior</span> : step.projectRequired && !submission ? <button className="learning-secondary" onClick={() => openSubmission(step)}>Entregar projecto</button> : <button className="learning-complete" disabled={Boolean(busy)} onClick={() => void completeStep(step)}>{busy === `step-${step.id}` ? 'A guardar…' : 'Aprendi · +10 XP'}</button>}</div>}
              {done && <span className="learning-done-label"><Check size={13} /> Aprendido</span>}
            </article>
          })}
        </div>

        {selectedTrack.enrollment && <section className="learning-peers" aria-labelledby="learning-peers-title"><div className="learning-section-title"><div><span className="welcome-kicker">APRENDER EM CONJUNTO</span><h3 id="learning-peers-title">Colegas na mesma etapa</h3></div><UsersRound size={18} /></div>{peersLoading ? <p>A procurar colegas…</p> : peers.length ? <div className="learning-peer-list">{peers.map((peer) => { const relation = connectionState(peer.username); const label = relation?.type === 'CONNECTED' ? 'Ligados' : relation?.type === 'PENDING' ? 'Pedido enviado' : relation?.type === 'RECEIVED' ? 'Ver pedido' : 'Conectar'; return <div className="learning-peer" key={peer.username}><a className="learning-peer-profile" href={`#/members/${encodeURIComponent(peer.username)}`}><span className="learning-peer-avatar">{peer.photoUrl ? <img src={peer.photoUrl} alt="" /> : peer.fullName.slice(0, 1).toUpperCase()}</span><span><strong>{peer.fullName}</strong><small>@{peer.username} · {peer.completedSteps} etapas</small></span></a>{relation?.type === 'RECEIVED' ? <button className="learning-peer-connect" onClick={onOpenConnections}>{label}</button> : <button className="learning-peer-connect" disabled={connecting || relation?.type === 'CONNECTED' || relation?.type === 'PENDING'} onClick={() => void onConnect(peer.username)}>{label}</button>}</div>})}</div> : <p>Ainda não encontrámos colegas nesta etapa. Quando mais membros começarem a trilha, aparecem aqui.</p>}</section>}
      </article>
    </> : <>
      <section className="learning-level-strip"><span className="learning-level-strip-icon"><BookOpen size={18} /></span><p><strong>Aprende fazendo.</strong> Cada etapa tem um resultado concreto; os projectos práticos podem ser partilhados para receber feedback.</p></section>
      {learning?.recentXp.length ? <section className="learning-xp-history" aria-label="XP recente"><div className="learning-xp-history-heading"><span><Sparkles size={16} /> XP recente</span><small>As tuas últimas conquistas</small></div><div className="learning-xp-history-list">{learning.recentXp.map((entry) => <div className="learning-xp-history-item" key={entry.id}><span><strong>{entry.action === 'PROJECT_SUBMITTED' ? 'Projecto entregue' : 'Etapa concluída'}</strong><small>{new Date(entry.createdAt).toLocaleDateString('pt-AO', { day: 'numeric', month: 'short' })}</small></span><b>+{entry.points} XP</b></div>)}</div></section> : null}
      <div className="learning-catalogue-filters"><div className="learning-filter-tabs" role="tablist" aria-label="Nível de aprendizagem">{(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as TrackLevel[]).map((value) => <button type="button" role="tab" aria-selected={levelFilter === value} className={levelFilter === value ? 'is-active' : ''} key={value} onClick={() => setLevelFilter(value)}>{levelLabels[value]}</button>)}</div><div className="learning-filter-tabs learning-area-tabs" aria-label="Área de estudo"><button type="button" className={!categoryFilter ? 'is-active' : ''} onClick={() => setCategoryFilter('')}>Todas as áreas</button>{categories.map((category) => <button type="button" className={categoryFilter === category ? 'is-active' : ''} key={category} onClick={() => setCategoryFilter(category)}>{category}</button>)}</div></div>
      {visibleTracks.length ? <div className="learning-track-grid">{visibleTracks.map((track) => <article className={`learning-track-card ${track.slug === 'logica-de-programacao-iniciante' ? 'learning-track-card-foundation' : ''}`} key={track.id}>
        <div className="learning-track-card-top"><span className="learning-track-icon"><BookOpen size={18} /></span><span className="learning-tags"><span>{track.category}</span>{!track.isPublished && <span className="learning-draft-tag">Rascunho</span>}</span></div>
        {track.slug === 'logica-de-programacao-iniciante' && <span className="learning-foundation-label">PRIMEIRO PASSO RECOMENDADO</span>}
        <h2>{track.title}</h2><p>{track.description}</p>
        <div className="learning-track-card-meta"><span>{levelLabels[track.level]}</span><span><Clock3 size={13} /> {track.durationWeeks} semanas</span><span>{track.steps.length} etapas</span></div>
        {track.enrollment && <div className="learning-card-progress"><span>{track.enrollment.progress.length}/{track.steps.length} etapas</span><div><span style={{ width: `${track.steps.length ? Math.round((track.enrollment.progress.length / track.steps.length) * 100) : 0}%` }} /></div></div>}
        <button className="learning-card-action" onClick={() => setSelectedId(track.id)}>{track.enrollment ? 'Continuar trilha' : 'Ver percurso'} <ArrowRight size={15} /></button>
      </article>)}</div> : <div className="learning-empty"><BookOpen size={22} /><strong>Estamos a preparar trilhas para este filtro.</strong><span>Experimenta outra área ou nível; o teu progresso fica guardado por conta.</span></div>}

      {visibleResources.length > 0 && <section className="learning-resource-section"><div className="learning-section-title"><div><span className="welcome-kicker">BIBLIOTECA DA COMUNIDADE</span><h3>Materiais para continuar</h3></div><LibraryBig size={18} /></div><div className="learning-resource-grid">{visibleResources.map((resource) => <article className="learning-resource-card" key={resource.id}><span className="learning-resource-cover">{resource.coverImageUrl ? <img src={resource.coverImageUrl} alt={`Capa de ${resource.title}`} loading="lazy" /> : <LibraryBig size={18} />}</span><div><div className="learning-resource-card-tags"><span>{resource.category}</span>{resource.level && <span>{levelLabels[resource.level]}</span>}{!resource.isPublished && <span className="learning-draft-tag">Oculto</span>}</div><h4>{resource.title}</h4>{resource.author && <small>Por {resource.author}</small>}<p>{resource.description}</p><a href={resource.url} target="_blank" rel="noreferrer">Abrir material <ExternalLink size={13} /></a></div>{user.role === 'ADMIN' && <button className="learning-resource-visibility" onClick={() => void runAction(`resource-${resource.id}`, () => apiRequest(`/learning/resources/${resource.id}`, { method: 'PATCH', body: JSON.stringify({ isPublished: !resource.isPublished }) }))}>{resource.isPublished ? 'Ocultar' : 'Publicar'}</button>}</article>)}</div></section>}

      {learning?.suggestedEvents.length ? <section className="learning-resource-section"><div className="learning-section-title"><div><span className="welcome-kicker">A APRENDER EM COMUNIDADE</span><h3>Eventos relacionados</h3></div><CalendarDays size={18} /></div><div className="learning-event-suggestions">{learning.suggestedEvents.map((event) => <article className="learning-event-suggestion" key={event.id}>{event.imageUrl && <img src={event.imageUrl} alt="" loading="lazy" />}<div><span>{event.category} · {new Date(event.startsAt).toLocaleDateString('pt-AO', { day: 'numeric', month: 'short' })}</span><h4>{event.title}</h4><p>{event.description}</p><small>{event.location || (event.meetingUrl ? 'Online' : 'Detalhes na página de actividades')}</small></div><button type="button" onClick={onOpenEvents}>Ver actividades <ArrowRight size={13} /></button></article>)}</div></section> : null}

      {user.role === 'ADMIN' && <details className="learning-admin-create"><summary><span><LockKeyhole size={16} /> Administração de trilhas</span><Plus size={16} /></summary>
        <form onSubmit={(event) => void saveTrack(event)}>
          <div className="learning-admin-form-heading"><h2>Criar uma trilha</h2><p>As novas trilhas começam como rascunho. Revê as etapas e publica quando estiverem prontas.</p></div>
          <div className="learning-admin-fields"><label>Nome<input required minLength={3} maxLength={160} value={trackTitle} onChange={(event) => setTrackTitle(event.target.value)} /></label><label>Área<input required minLength={2} maxLength={80} value={trackCategory} onChange={(event) => setTrackCategory(event.target.value)} placeholder="Programação, Redes…" /></label><label>Nível<select value={trackLevel} onChange={(event) => setTrackLevel(event.target.value as TrackLevel)}>{Object.entries(levelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Duração em semanas<input type="number" min={1} max={52} required value={trackWeeks} onChange={(event) => setTrackWeeks(Number(event.target.value))} /></label></div>
          <label className="learning-admin-description">Descrição<textarea required minLength={20} maxLength={2000} value={trackDescription} onChange={(event) => setTrackDescription(event.target.value)} /></label>
          <div className="learning-admin-step-list"><div className="learning-admin-steps-heading"><h3>Etapas</h3><button type="button" className="learning-secondary" onClick={() => setTrackSteps((current) => [...current, { ...initialTrackStep }])}><Plus size={14} /> Adicionar etapa</button></div>
            {trackSteps.map((step, index) => <fieldset className="learning-admin-step" key={index}><legend>Etapa {index + 1}</legend><button type="button" className="learning-remove-step" aria-label={`Remover etapa ${index + 1}`} disabled={trackSteps.length <= 2} onClick={() => setTrackSteps((current) => current.filter((_, stepIndex) => stepIndex !== index))}>Remover</button>
              <label>Título<input required minLength={3} maxLength={160} value={step.title} onChange={(event) => setTrackSteps((current) => current.map((item, stepIndex) => stepIndex === index ? { ...item, title: event.target.value } : item))} /></label>
              <label>Descrição<textarea required minLength={10} maxLength={3000} value={step.description} onChange={(event) => setTrackSteps((current) => current.map((item, stepIndex) => stepIndex === index ? { ...item, description: event.target.value } : item))} /></label>
              <label>Resultado esperado<input required minLength={3} maxLength={500} value={step.outcome} onChange={(event) => setTrackSteps((current) => current.map((item, stepIndex) => stepIndex === index ? { ...item, outcome: event.target.value } : item))} /></label>
              <label>Tempo estimado em minutos<input required type="number" min={5} max={1440} value={step.estimatedMinutes} onChange={(event) => setTrackSteps((current) => current.map((item, stepIndex) => stepIndex === index ? { ...item, estimatedMinutes: Number(event.target.value) } : item))} /></label>
              <label className="learning-publish-choice"><input type="checkbox" checked={step.projectRequired} onChange={(event) => setTrackSteps((current) => current.map((item, stepIndex) => stepIndex === index ? { ...item, projectRequired: event.target.checked } : item))} /> Exigir entrega de projecto</label>
            </fieldset>)}
          </div>
          <button className="learning-primary" disabled={busy === 'create-track'}>{busy === 'create-track' ? 'A criar…' : 'Guardar rascunho'}</button>
        </form>
      </details>}
      {user.role === 'ADMIN' && <details className="learning-admin-create"><summary><span><LibraryBig size={16} /> Gerir biblioteca de aprendizagem</span><Plus size={16} /></summary><form onSubmit={(event) => void saveResource(event)}><div className="learning-admin-form-heading"><h2>Adicionar material</h2><p>Publica um e-book ou recurso recomendado. Usa um link que a comunidade possa abrir legalmente.</p></div><div className="learning-admin-fields"><label>Título<input required minLength={3} maxLength={160} value={resourceTitle} onChange={(event) => setResourceTitle(event.target.value)} /></label><label>Autor (opcional)<input maxLength={160} value={resourceAuthor} onChange={(event) => setResourceAuthor(event.target.value)} /></label><label>Área<input required minLength={2} maxLength={80} value={resourceCategory} onChange={(event) => setResourceCategory(event.target.value)} /></label><label>Nível<select value={resourceLevel} onChange={(event) => setResourceLevel(event.target.value as TrackLevel | '')}><option value="">Todos os níveis</option>{Object.entries(levelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div><label className="learning-admin-description">Descrição<textarea required minLength={10} maxLength={1000} value={resourceDescription} onChange={(event) => setResourceDescription(event.target.value)} /></label><label className="learning-admin-description">Link do material<input required type="url" value={resourceUrl} onChange={(event) => setResourceUrl(event.target.value)} placeholder="https://…" /></label><div className="learning-resource-cover-picker"><span>Capa do livro <small>Opcional · até 1 MB após compressão</small></span>{resourceCoverData && <div className="learning-resource-cover-preview"><img src={resourceCoverData} alt="Pré-visualização da capa" /><button type="button" className="learning-secondary" onClick={() => setResourceCoverData('')}><X size={13} /> Remover capa</button></div>}<label className="learning-resource-file-button"><ImagePlus size={15} />{preparingResourceCover ? 'A preparar imagem…' : resourceCoverData ? 'Escolher outra imagem' : 'Adicionar imagem do livro'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={preparingResourceCover || busy === 'create-resource'} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; setPreparingResourceCover(true); setResourceCoverError(''); void prepareResourceCover(file).then(setResourceCoverData).catch((cause: unknown) => setResourceCoverError(cause instanceof Error ? cause.message : 'Não foi possível preparar a imagem.')).finally(() => setPreparingResourceCover(false)) }} /></label>{resourceCoverError && <span className="learning-resource-cover-error" role="alert">{resourceCoverError}</span>}</div><button className="learning-primary" disabled={busy === 'create-resource' || preparingResourceCover}>{busy === 'create-resource' ? 'A publicar…' : 'Publicar material'}</button></form></details>}
    </>}
  </section>
}
