import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleAlert, Clock3, ExternalLink, GraduationCap, LockKeyhole, Plus, Rocket, Sparkles, UsersRound } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import { ApiRequestError, apiRequest } from '../../../services/apiClient'

type LearningStep = {
  id: string; position: number; title: string; description: string; outcome: string; resourceUrl: string | null
  estimatedMinutes: number; projectRequired: boolean
}
type LearningSubmission = { id: string; stepId: string; title: string; description: string; projectUrl: string | null; postId: string | null; submittedAt: string }
type LearningEnrollment = { id: string; currentLevel: TrackLevel; weeklyHours: number; goal: string | null; startedAt: string; completedAt: string | null; progress: { stepId: string; completedAt: string }[]; submissions: LearningSubmission[] }
type TrackLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
type LearningTrack = {
  id: string; slug: string; title: string; description: string; category: string; level: TrackLevel; durationWeeks: number
  isPublished: boolean; enrolledCount: number; steps: LearningStep[]; enrollment: LearningEnrollment | null
}
type LevelSummary = { number: number; title: string; minXp: number; totalXp: number; progress: number; nextLevel: { number: number; title: string; minXp: number } | null }
type RecentXp = { id: string; action: 'STEP_COMPLETED' | 'PROJECT_SUBMITTED'; points: number; createdAt: string }
type LearningHome = { level: LevelSummary; tracks: LearningTrack[]; recentXp: RecentXp[] }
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

export default function LearningSection({ user, connectionState, onConnect, onOpenConnections, connecting }: {
  user: AuthUser
  connectionState: (username: string) => ConnectionState
  onConnect: (username: string) => Promise<boolean>
  onOpenConnections: () => void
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

        {!selectedTrack.enrollment ? <form className="learning-start-form" onSubmit={(event) => void enroll(event)}><div className="learning-start-copy"><strong>Vamos ajustar o plano ao teu ritmo.</strong><p>O percurso mantém as mesmas etapas; estimamos a duração pelo tempo que podes dedicar.</p></div><div className="learning-start-fields"><label>Nível actual<select value={currentLevel} onChange={(event) => setCurrentLevel(event.target.value as TrackLevel)}>{Object.entries(levelLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Horas de estudo por semana<select value={weeklyHours} onChange={(event) => setWeeklyHours(Number(event.target.value))}>{[1, 2, 3, 4, 6, 8, 10].map((hours) => <option key={hours} value={hours}>{hours} {hours === 1 ? 'hora' : 'horas'}</option>)}</select></label><label className="learning-goal-field">O teu objectivo <span>Opcional</span><input maxLength={500} value={learningGoal} onChange={(event) => setLearningGoal(event.target.value)} placeholder="Ex.: criar o meu primeiro portfólio" /></label></div><div className="learning-start-footer"><small>Duração estimada: {Math.max(1, Math.ceil(selectedTrack.steps.reduce((sum, step) => sum + step.estimatedMinutes, 0) / (weeklyHours * 60)))} semanas</small><button className="learning-primary" disabled={busy === `enroll-${selectedTrack.id}`}>{busy === `enroll-${selectedTrack.id}` ? 'A iniciar…' : 'Começar trilha'} <ArrowRight size={16} /></button></div></form> : <div className="learning-progress-panel"><div><strong>{selectedTrack.enrollment.completedAt ? 'Trilha concluída' : `${completedCount} de ${selectedTrack.steps.length} etapas concluídas`}</strong><span>{progressPercent}%</span></div><div className="learning-progress-meter"><span style={{ width: `${progressPercent}%` }} /></div><small>Plano: {selectedTrack.enrollment.weeklyHours} h/semana · Nível {levelLabels[selectedTrack.enrollment.currentLevel]}{selectedTrack.enrollment.goal ? ` · Objectivo: ${selectedTrack.enrollment.goal}` : ''}</small></div>}

        <div className="learning-steps">
          <div className="learning-section-title"><div><span className="welcome-kicker">O PERCURSO</span><h3>Etapas da trilha</h3></div><span>{selectedTrack.steps.length} etapas</span></div>
          {selectedTrack.steps.map((step, index) => {
            const done = Boolean(selectedTrack.enrollment?.progress.some((item) => item.stepId === step.id))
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
              {selectedTrack.enrollment && !done && <div className="learning-step-actions">{!canStart ? <span className="learning-locked-step">Conclui a etapa anterior</span> : step.projectRequired && !submission ? <button className="learning-secondary" onClick={() => openSubmission(step)}>Entregar projecto</button> : <button className="learning-complete" disabled={Boolean(busy)} onClick={() => void completeStep(step)}>{busy === `step-${step.id}` ? 'A guardar…' : 'Concluir · +10 XP'}</button>}</div>}
              {done && <span className="learning-done-label">Concluída</span>}
            </article>
          })}
        </div>

        {selectedTrack.enrollment && <section className="learning-peers" aria-labelledby="learning-peers-title"><div className="learning-section-title"><div><span className="welcome-kicker">APRENDER EM CONJUNTO</span><h3 id="learning-peers-title">Colegas na mesma etapa</h3></div><UsersRound size={18} /></div>{peersLoading ? <p>A procurar colegas…</p> : peers.length ? <div className="learning-peer-list">{peers.map((peer) => { const relation = connectionState(peer.username); const label = relation?.type === 'CONNECTED' ? 'Ligados' : relation?.type === 'PENDING' ? 'Pedido enviado' : relation?.type === 'RECEIVED' ? 'Ver pedido' : 'Conectar'; return <div className="learning-peer" key={peer.username}><a className="learning-peer-profile" href={`#/members/${encodeURIComponent(peer.username)}`}><span className="learning-peer-avatar">{peer.photoUrl ? <img src={peer.photoUrl} alt="" /> : peer.fullName.slice(0, 1).toUpperCase()}</span><span><strong>{peer.fullName}</strong><small>@{peer.username} · {peer.completedSteps} etapas</small></span></a>{relation?.type === 'RECEIVED' ? <button className="learning-peer-connect" onClick={onOpenConnections}>{label}</button> : <button className="learning-peer-connect" disabled={connecting || relation?.type === 'CONNECTED' || relation?.type === 'PENDING'} onClick={() => void onConnect(peer.username)}>{label}</button>}</div>})}</div> : <p>Ainda não encontrámos colegas nesta etapa. Quando mais membros começarem a trilha, aparecem aqui.</p>}</section>}
      </article>
    </> : <>
      <section className="learning-level-strip"><span className="learning-level-strip-icon"><BookOpen size={18} /></span><p><strong>Aprende fazendo.</strong> Cada etapa tem um resultado concreto; os projectos práticos podem ser partilhados para receber feedback.</p></section>
      {learning?.recentXp.length ? <section className="learning-xp-history" aria-label="XP recente"><div className="learning-xp-history-heading"><span><Sparkles size={16} /> XP recente</span><small>As tuas últimas conquistas</small></div><div className="learning-xp-history-list">{learning.recentXp.map((entry) => <div className="learning-xp-history-item" key={entry.id}><span><strong>{entry.action === 'PROJECT_SUBMITTED' ? 'Projecto entregue' : 'Etapa concluída'}</strong><small>{new Date(entry.createdAt).toLocaleDateString('pt-AO', { day: 'numeric', month: 'short' })}</small></span><b>+{entry.points} XP</b></div>)}</div></section> : null}
      {learning?.tracks.length ? <div className="learning-track-grid">{learning.tracks.map((track) => <article className="learning-track-card" key={track.id}>
        <div className="learning-track-card-top"><span className="learning-track-icon"><BookOpen size={18} /></span><span className="learning-tags"><span>{track.category}</span>{!track.isPublished && <span className="learning-draft-tag">Rascunho</span>}</span></div>
        <h2>{track.title}</h2><p>{track.description}</p>
        <div className="learning-track-card-meta"><span>{levelLabels[track.level]}</span><span><Clock3 size={13} /> {track.durationWeeks} semanas</span><span>{track.steps.length} etapas</span></div>
        {track.enrollment && <div className="learning-card-progress"><span>{track.enrollment.progress.length}/{track.steps.length} etapas</span><div><span style={{ width: `${track.steps.length ? Math.round((track.enrollment.progress.length / track.steps.length) * 100) : 0}%` }} /></div></div>}
        <button className="learning-card-action" onClick={() => setSelectedId(track.id)}>{track.enrollment ? 'Continuar trilha' : 'Ver percurso'} <ArrowRight size={15} /></button>
      </article>)}</div> : <div className="learning-empty"><BookOpen size={22} /><strong>As trilhas estão a ser preparadas.</strong><span>Em breve vais encontrar percursos de Programação e Redes.</span></div>}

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
    </>}
  </section>
}
