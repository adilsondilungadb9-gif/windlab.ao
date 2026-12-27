import { useEffect, useState } from 'react'
import {
  ArrowLeft, BriefcaseBusiness, Code2, ExternalLink, Github, Heart,
  Instagram, Linkedin, Mail, MapPin, MessageCircle, Newspaper, ShieldCheck, Menu,
  CalendarDays, GraduationCap, Network, UserRound,
} from 'lucide-react'
import type { AuthUser, MemberProfile, PublicProfilePerformance, PublicProfileProject } from '@windlab/shared'
import { Check, Pencil, Plus, UserRoundPlus, X } from 'lucide-react'
import { apiRequest } from '../../services/apiClient'
import { initials } from '../dashboard/dashboard.utils'
import DashboardSidebar from '../dashboard/components/DashboardSidebar'
import type { Section } from '../dashboard/dashboard.types'
import profileCover from '../../assets/profile-cover.svg'
import '../../styles/public-profile-layout.css'

type PublicMember = MemberProfile & { performance: PublicProfilePerformance }
type Relationship = { ownProfile: boolean; following: boolean; connection: 'CONNECTED' | 'PENDING' | 'RECEIVED' | null }

const emptyPerformance: PublicProfilePerformance = {
  postCount: 0, commentCount: 0, receivedReactions: 0, projectCount: 0,
  connectionCount: 0, contributionDays: [], latestPost: null, recentActivity: [], projects: [],
  learning: { number: 1, title: 'Iniciante', totalXp: 0, progress: 0, nextLevel: { number: 2, title: 'Explorador', minXp: 100 }, activeTracks: 0, completedSteps: 0, submittedProjects: 0 },
}

const levelNames = {
  BEGINNER: 'Iniciante', INTERMEDIATE: 'Intermédio', ADVANCED: 'Avançado', PROFESSIONAL: 'Profissional',
}

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(date)
}

function ContributionGrid({ days }: { days: PublicProfilePerformance['contributionDays'] }) {
  const byDate = new Map(days.map(({ date, count }) => [date, count]))
  const end = new Date()
  end.setUTCHours(0, 0, 0, 0)
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - 364)
  start.setUTCDate(start.getUTCDate() - start.getUTCDay())
  const cells: { date: string; count: number }[] = []
  for (const cursor = new Date(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    const date = cursor.toISOString().slice(0, 10)
    cells.push({ date, count: byDate.get(date) ?? 0 })
  }
  const level = (count: number) => count <= 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4
  return <div className="member-profile-graph-scroll"><div className="member-profile-graph" role="img" aria-label="Contribuições diárias no último ano">
    {cells.map(({ date, count }) => <span key={date} data-level={level(count)} title={date + ' · ' + count + ' contribuições'} />)}
  </div></div>
}

function ProjectCard({ project }: { project: PublicProfileProject }) {
  return <article className="member-profile-work-card">
    <div className="member-profile-work-image">
      {project.coverImageUrl ? <img src={project.coverImageUrl} alt="" /> : <Code2 size={28} aria-hidden="true" />}
    </div>
    <div className="member-profile-work-copy">
      <span>{project.category}</span><h3>{project.name}</h3><p>{project.description}</p>
    </div>
  </article>
}

export default function PublicProfilePage({ username, onLogout }: { username: string; onLogout: () => Promise<void> }) {
  const [profile, setProfile] = useState<PublicMember | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [relationship, setRelationship] = useState<Relationship | null>(null)
  const [signedIn, setSignedIn] = useState(false)
  const [viewerUsername, setViewerUsername] = useState('')
  const [viewer, setViewer] = useState<AuthUser | null>(null)
  const [viewerPhoto, setViewerPhoto] = useState<string | null>(null)
  const [mobileNav, setMobileNav] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState('')
  const [editingBio, setEditingBio] = useState(false)
  const [bioDraft, setBioDraft] = useState('')

  useEffect(() => {
    let active = true
    setRelationship(null); setSignedIn(false); setViewerUsername(''); setViewer(null); setViewerPhoto(null); setActionError(''); setEditingBio(false)
    apiRequest<{ user: AuthUser }>('/auth/me')
      .then(async ({ data: session }) => {
        if (active) { setSignedIn(true); setViewer(session.user); setViewerUsername(session.user.username.toLowerCase()) }
        void apiRequest<{ profile: MemberProfile }>('/profiles/me').then(({ data }) => { if (active) setViewerPhoto(data.profile.photoUrl) }).catch(() => undefined)
        const { data } = await apiRequest<Relationship>('/profiles/' + encodeURIComponent(username) + '/relationship')
        if (active) { setSignedIn(true); setRelationship(data) }
      })
      .catch((cause: unknown) => {
        if (active && cause instanceof Error && 'status' in cause && cause.status !== 401) {
          setActionError('Não foi possível carregar as ações deste perfil. Tenta novamente mais tarde.')
        }
      })
    return () => { active = false }
  }, [username])

  const toggleFollow = async () => {
    if (!relationship || actionLoading) return
    setActionLoading(true); setActionError('')
    try {
      const { data } = await apiRequest<{ following: boolean }>('/profiles/' + encodeURIComponent(username) + '/follow', { method: relationship.following ? 'DELETE' : 'PUT' })
      setRelationship({ ...relationship, following: data.following })
      setProfile((current) => current ? { ...current, performance: { ...current.performance, followerCount: Math.max(0, (current.performance.followerCount ?? 0) + (data.following ? 1 : -1)) } } : current)
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : 'Não foi possível atualizar o seguimento.') }
    finally { setActionLoading(false) }
  }

  const connect = async () => {
    if (!relationship || actionLoading) return
    setActionLoading(true); setActionError('')
    try {
      await apiRequest('/connections/' + encodeURIComponent(username), { method: 'POST' })
      setRelationship({ ...relationship, connection: 'PENDING' })
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : 'Não foi possível enviar o pedido.') }
    finally { setActionLoading(false) }
  }

  const saveBio = async () => {
    setActionLoading(true); setActionError('')
    try {
      const { data } = await apiRequest<{ profile: MemberProfile }>('/profiles/me', { method: 'PATCH', body: JSON.stringify({ bio: bioDraft.trim() || null }) })
      setProfile((current) => current ? { ...current, bio: data.profile.bio } : current)
      setEditingBio(false)
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : 'Não foi possível guardar a biografia.') }
    finally { setActionLoading(false) }
  }

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setProfile(null)
    apiRequest<{ profile: PublicMember }>('/profiles/' + encodeURIComponent(username))
      .then(({ data }) => {
        if (!active) return
        const performance = data.profile.performance ?? emptyPerformance
        setProfile({
          ...data.profile,
          skills: Array.isArray(data.profile.skills) ? data.profile.skills : [],
          performance: {
            ...emptyPerformance, ...performance,
            contributionDays: Array.isArray(performance.contributionDays) ? performance.contributionDays : [],
            recentActivity: Array.isArray(performance.recentActivity) ? performance.recentActivity : [],
            projects: Array.isArray(performance.projects) ? performance.projects : [],
          },
        })
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar este perfil.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [username])

  const feedLink = '#/app?section=Comunidade'
  const navigateToSection = (section: Section) => {
    setMobileNav(false)
    window.location.hash = '/app?section=' + encodeURIComponent(section)
  }
  const logout = async () => {
    try { await onLogout() }
    catch { setLogoutError('Não foi possível terminar a sessão. Tenta novamente.') }
  }
  const socialLinks = profile ? [
    { label: 'Email', href: profile.contactEmail ? 'mailto:' + profile.contactEmail : '', icon: Mail },
    { label: 'GitHub', href: profile.githubUrl, icon: Github },
    { label: 'LinkedIn', href: profile.linkedinUrl, icon: Linkedin },
    { label: 'Instagram', href: profile.instagramUrl, icon: Instagram },
    { label: 'Website', href: profile.websiteUrl, icon: ExternalLink },
  ].filter((link) => link.href) : []

  return <div className="app-shell member-profile-page">
    <DashboardSidebar user={viewer} photoUrl={viewerPhoto} active={null} mobileNav={mobileNav} logoutError={logoutError}
      onSelect={navigateToSection} onLogout={() => void logout()} onCloseMobile={() => setMobileNav(false)} />
    <main className="member-profile-main">
      <div className="member-profile-container">
        <div className="member-profile-breadcrumb"><button className="member-profile-menu-toggle" type="button" aria-label="Abrir navegação" onClick={() => setMobileNav(true)}><Menu size={19} /></button><a href={feedLink}><ArrowLeft size={16} /> Voltar ao feed</a><span>Perfil público</span></div>
        {loading ? <div className="member-profile-message" role="status">A carregar perfil...</div> :
          !profile ? <div className="member-profile-message" role="alert">{error || 'Este perfil não está disponível.'}</div> : <>
          <section className="member-profile-hero" aria-label="Identidade do membro">
            <div className="member-profile-cover"><img src={profileCover} alt="" /></div>
            <div className="member-profile-hero-body">
              <div className="member-profile-avatar">
                {profile.photoUrl ? <img src={profile.photoUrl} alt={'Fotografia de ' + profile.fullName} /> : initials(profile.fullName)}
              </div>
              <div className="member-profile-header">
                <div className="member-profile-name">
                  <div className="member-profile-name-line"><h1>{profile.fullName}</h1>
                    {profile.role !== 'MEMBER' && <span className="member-profile-role" title={profile.role === 'ADMIN' ? 'Administrador' : 'Moderador'}><ShieldCheck size={15} /></span>}
                  </div>
                  <p>@{profile.username}{profile.professionalArea ? ' · ' + profile.professionalArea : ''}</p>
                  <div className="member-profile-follow-counts" aria-label="Seguimento">
                    <span><b>{profile.performance.followerCount ?? 0}</b> Seguidores</span>
                    <span><b>{profile.performance.followingCount ?? 0}</b> A seguir</span>
                  </div>
                </div>
                <div className="member-profile-actions">
                  {relationship?.ownProfile || viewerUsername === profile.username.toLowerCase() ? <button type="button" onClick={() => { setBioDraft(profile.bio ?? ''); setEditingBio(true); setActionError('') }}><Pencil size={15} /> Editar biografia</button>
                    : signedIn && relationship ? <>
                      <button type="button" className="member-profile-primary" aria-pressed={relationship.following} disabled={actionLoading} onClick={() => void toggleFollow()}>{relationship.following ? <Check size={15} /> : <Plus size={15} />}{relationship.following ? 'A seguir' : 'Seguir'}</button>
                      {relationship.connection === 'CONNECTED' ? <span className="member-profile-action-status"><Check size={14} /> Ligados</span>
                        : relationship.connection === 'PENDING' ? <span className="member-profile-action-status">Pedido enviado</span>
                        : relationship.connection === 'RECEIVED' ? <a href="#/app?section=Ligações">Responder ao pedido</a>
                        : <button type="button" disabled={actionLoading} onClick={() => void connect()}><UserRoundPlus size={15} /> Conectar</button>}
                    </> : signedIn ? <button type="button" className="member-profile-primary" disabled><Plus size={15} /> {actionError ? 'Seguir indisponível' : 'A carregar Seguir...'}</button>
                      : <a href="#/login" className="member-profile-primary"><Plus size={15} /> Entrar para seguir</a>}
                </div>
              </div>
            </div>
          </section>
          {editingBio && <form className="member-profile-bio-editor" onSubmit={(event) => { event.preventDefault(); void saveBio() }}>
            <label htmlFor="public-bio">Biografia</label>
            <textarea id="public-bio" rows={4} maxLength={500} value={bioDraft} onChange={(event) => setBioDraft(event.target.value)} placeholder="Escreve uma breve apresentação." />
            <div><small>{bioDraft.length}/500</small><button type="button" onClick={() => setEditingBio(false)}><X size={14} /> Cancelar</button><button type="submit" disabled={actionLoading}>{actionLoading ? 'A guardar...' : 'Guardar'}</button></div>
          </form>}
          {actionError && <p className="member-profile-action-error" role="alert">{actionError}</p>}
          <div className="member-profile-columns">
            <div className="member-profile-content">
              <section className="member-profile-panel">
                <h2>Sobre mim</h2>
                <p className="member-profile-bio">{profile.bio || 'Este membro ainda não adicionou uma biografia.'}</p>
                {profile.skills.length > 0 && <><h3 className="member-profile-subheading">Competências</h3><div className="member-profile-skills">{profile.skills.map((skill) => <span key={skill}>{skill}</span>)}</div></>}
              </section>
              <section className="member-profile-panel">
                <h2>Projectos</h2>
                {profile.performance.projects.length ? <div className="member-profile-work-grid">
                  {profile.performance.projects.map((project) => <ProjectCard key={project.id} project={project} />)}
                </div> : <p className="member-profile-muted">Ainda não há projectos publicados.</p>}
              </section>
              <section className="member-profile-panel">
                <h2>Contribuições</h2>
                <p className="member-profile-muted">Actividade na comunidade no último ano</p>
                <ContributionGrid days={profile.performance.contributionDays} />
              </section>
              {profile.performance.latestPost && <section className="member-profile-panel">
                <h2>Última publicação</h2><article className="member-profile-post"><p>{profile.performance.latestPost.detail}</p>
                  <time dateTime={profile.performance.latestPost.createdAt}>{formatDate(profile.performance.latestPost.createdAt)}</time>
                </article>
              </section>}
            </div>
            <aside className="member-profile-details-column" aria-label="Informações do membro">
              <section className="member-profile-panel">
                <h2>Informações</h2>
                <div className="member-profile-facts">
                  {profile.professionalArea && <div><BriefcaseBusiness size={17} /><span><small>Área profissional</small><strong>{profile.professionalArea}</strong></span></div>}
                  {profile.experienceLevel && <div><UserRound size={17} /><span><small>Experiência</small><strong>{levelNames[profile.experienceLevel]}</strong></span></div>}
                  {profile.location && <div><MapPin size={17} /><span><small>Localização</small><strong>{profile.location}</strong></span></div>}
                  <div><CalendarDays size={17} /><span><small>Membro desde</small><strong>{formatDate(profile.memberSince)}</strong></span></div>
                </div>
                {socialLinks.length > 0 && <div className="member-profile-socials" aria-label="Contactos e redes">
                  {socialLinks.map(({ label, href, icon: Icon }) => <a key={label} href={href || undefined} target={label === 'Email' ? undefined : '_blank'} rel="noreferrer" aria-label={label} title={label}><Icon size={17} /></a>)}
                </div>}
              </section>
              <section className="member-profile-panel">
                <h2>Na comunidade</h2>
                <div className="member-profile-stats">
                  <span><Newspaper size={16} /><b>{profile.performance.postCount}</b> Publicações</span>
                  <span><MessageCircle size={16} /><b>{profile.performance.commentCount}</b> Comentários</span>
                  <span><Heart size={16} /><b>{profile.performance.receivedReactions}</b> Gostos</span>
                  <span><Network size={16} /><b>{profile.performance.connectionCount}</b> Ligações</span>
                </div>
                <div className="member-profile-learning-summary">
                  <div className="member-profile-learning-heading"><span className="member-profile-learning-icon"><GraduationCap size={17} /></span><span><small>Progresso de aprendizagem</small><strong>Nível {profile.performance.learning.number} · {profile.performance.learning.title}</strong></span><b>{profile.performance.learning.totalXp} XP</b></div>
                  <div className="member-profile-learning-meter"><span style={{ width: `${profile.performance.learning.progress}%` }} /></div>
                  <p>{profile.performance.learning.nextLevel ? `${profile.performance.learning.nextLevel.minXp - profile.performance.learning.totalXp} XP para ${profile.performance.learning.nextLevel.title}` : 'Nível máximo alcançado'} · {profile.performance.learning.completedSteps} etapas concluídas · {profile.performance.learning.submittedProjects} projectos entregues</p>
                </div>
              </section>
            </aside>
          </div>
        </>}
      </div>
    </main>
  </div>
}
