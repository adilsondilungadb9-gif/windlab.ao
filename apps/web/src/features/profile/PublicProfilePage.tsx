import { useEffect, useState } from 'react'
import { ArrowLeft, BriefcaseBusiness, Code2, ExternalLink, Github, Heart, Linkedin, MapPin, Star, Users } from 'lucide-react'
import type { MemberProfile, PublicProfilePerformance, PublicProfileProject } from '@windlab/shared'
import { apiRequest } from '../../services/apiClient'
import { initials } from '../dashboard/dashboard.utils'
import '../../styles/public-profile.css'
import '../../styles/public-profile-dashboard.css'
import '../../styles/public-profile-theme.css'

type PublicMember = MemberProfile & { performance: PublicProfilePerformance }

const emptyPerformance: PublicProfilePerformance = {
  postCount: 0,
  commentCount: 0,
  receivedReactions: 0,
  projectCount: 0,
  connectionCount: 0,
  recentActivity: [],
  projects: [],
}

const projectStatus: Record<PublicProfileProject['status'], string> = {
  IDEA: 'Em planeamento',
  IN_PROGRESS: 'Em desenvolvimento',
  PAUSED: 'Em pausa',
  COMPLETED: 'Concluído',
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(new Date(value))
}

function ProjectCard({ project }: { project: PublicProfileProject }) {
  return (
    <article className="public-project-card">
      <div className="public-project-topline">
        <span className="public-project-icon"><Code2 size={18} /></span>
        <span className={`public-project-status public-project-status-${project.status.toLowerCase()}`}>
          {projectStatus[project.status]}
        </span>
      </div>
      <div className="public-project-title-row">
        <h3>{project.name}</h3>
        <Star size={15} aria-hidden="true" />
      </div>
      <span className="public-project-category">{project.category}</span>
      <p>{project.description || 'Este projecto ainda não tem descrição.'}</p>
      {project.skills.length > 0 && <div className="public-project-skills">{project.skills.slice(0, 4).map((skill) => <span key={skill}>{skill}</span>)}</div>}
    </article>
  )
}

export default function PublicProfilePage({ username }: { username: string }) {
  const [profile, setProfile] = useState<PublicMember | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setProfile(null)

    apiRequest<{ profile: PublicMember }>(`/profiles/${encodeURIComponent(username)}`)
      .then(({ data }) => {
        if (!active) return
        setProfile({
          ...data.profile,
          skills: Array.isArray(data.profile.skills) ? data.profile.skills : [],
          performance: {
            ...emptyPerformance,
            ...(data.profile.performance ?? {}),
            recentActivity: Array.isArray(data.profile.performance?.recentActivity) ? data.profile.performance.recentActivity : [],
            projects: Array.isArray(data.profile.performance?.projects) ? data.profile.performance.projects : [],
          },
        })
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar este perfil.')
      })
      .finally(() => { if (active) setLoading(false) })

    return () => { active = false }
  }, [username])

  return (
    <main className="public-profile-page">
      <button className="public-profile-back" onClick={() => { window.location.hash = '#/' }}>
        <ArrowLeft size={15} /> Voltar à WindLab
      </button>

      {loading ? (
        <div className="profile-loading" role="status">A carregar perfil...</div>
      ) : profile ? (
        <div className="public-profile-layout">
          <aside className="public-profile-sidebar">
            <section className="public-profile-card public-profile-identity">
              <div className="public-profile-avatar">
                {profile.photoUrl ? <img src={profile.photoUrl} alt={`Fotografia de ${profile.fullName}`} /> : initials(profile.fullName)}
              </div>
              <div className="public-profile-heading">
                <h1>{profile.fullName}</h1>
                <p>@{profile.username}</p>
              </div>
              {profile.professionalArea && <p className="public-profile-area">{profile.professionalArea}{profile.experienceLevel ? ` · ${profile.experienceLevel === 'BEGINNER' ? 'Iniciante' : profile.experienceLevel === 'INTERMEDIATE' ? 'Intermédio' : profile.experienceLevel === 'ADVANCED' ? 'Avançado' : 'Profissional'}` : ''}</p>}
              {profile.bio && <p className="public-profile-bio">{profile.bio}</p>}
              {profile.location && <p className="public-profile-location"><MapPin size={15} />{profile.location}</p>}
              <p className="public-profile-member-since">Membro desde {formatDate(profile.memberSince)}</p>
              {(profile.websiteUrl || profile.githubUrl || profile.linkedinUrl) && <nav className="public-profile-links" aria-label="Ligações do perfil">
                {profile.websiteUrl && <a href={profile.websiteUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Website</a>}
                {profile.githubUrl && <a href={profile.githubUrl} target="_blank" rel="noreferrer"><Github size={15} /> GitHub</a>}
                {profile.linkedinUrl && <a href={profile.linkedinUrl} target="_blank" rel="noreferrer"><Linkedin size={15} /> LinkedIn</a>}
              </nav>}
            </section>

            {profile.skills.length > 0 && <section className="public-profile-card public-profile-skill-card">
              <div className="public-section-heading"><h2>Competências e tecnologias</h2></div>
              <div className="public-profile-skills">{profile.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
            </section>}
          </aside>

          <section className="public-profile-content" aria-label="Portfólio e desempenho na comunidade">
            <header className="public-content-heading">
              <div><span className="public-profile-eyebrow">WINDLAB COMMUNITY</span><h2>Visão geral</h2><p>Perfil profissional e participação de {profile.fullName} na comunidade.</p></div>
            </header>

            <section className="public-profile-stats" aria-label="Resumo da comunidade">
              <article className="public-stat-card"><span>Projectos</span><BriefcaseBusiness size={17} /><strong>{profile.performance.projectCount}</strong></article>
              <article className="public-stat-card"><span>Publicações</span><Code2 size={17} /><strong>{profile.performance.postCount}</strong></article>
              <article className="public-stat-card"><span>Reacções recebidas</span><Heart size={17} /><strong>{profile.performance.receivedReactions}</strong></article>
              <article className="public-stat-card"><span>Ligações</span><Users size={17} /><strong>{profile.performance.connectionCount}</strong></article>
            </section>

            <section className="public-profile-projects">
              <div className="public-section-heading public-projects-heading"><div><h2>Projectos</h2><p>Trabalho e ideias partilhadas com a comunidade.</p></div><span>{profile.performance.projects.length} apresentados</span></div>
              {profile.performance.projects.length ? <div className="public-project-grid">{profile.performance.projects.map((project) => <ProjectCard key={project.id} project={project} />)}</div> : <div className="public-profile-empty">Os projectos deste membro aparecerão aqui quando forem publicados.</div>}
            </section>
          </section>
        </div>
      ) : (
        <div className="profile-alert" role="alert">{error || 'Este perfil não está disponível.'}</div>
      )}
    </main>
  )
}
