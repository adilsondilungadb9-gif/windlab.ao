import { Activity, ArrowRight, BadgeCheck, BriefcaseBusiness, Code2, Globe2, Github, GraduationCap, Heart, Linkedin, Mail, MapPin, Users } from 'lucide-react'
import type { AuthUser, MemberProfile, PublicProfilePerformance } from '@windlab/shared'
import type { Post, Section } from '../dashboard.types'
import { categoryLabels, initials, postTime } from '../dashboard.utils'

export type DashboardProfile = MemberProfile & { performance: PublicProfilePerformance }

export default function DashboardRightRail({ user, profile, posts, members, onSelect }: { user: AuthUser; profile: DashboardProfile | null; posts: Post[]; members: MemberProfile[]; onSelect: (section: Section) => void }) {
  const name = profile?.fullName ?? user.profile?.fullName ?? user.username

  const featuredMembers = members.filter((member) => member.username !== user.username).slice(0, 4)
  const openProfile = (username: string) => { window.location.hash = `#/members/${encodeURIComponent(username)}` }

  return <aside className="right-rail">
    <section className="profile-rail-card" aria-label="O teu perfil público">
      <div className="profile-rail-identity">
        <div className="profile-orbit"><div className="avatar avatar-user">{profile?.photoUrl ? <img src={profile.photoUrl} alt="" /> : initials(name)}</div></div>
        <div className="profile-rail-name"><h3>{name} <BadgeCheck size={15} aria-label="Membro WindLab" /></h3><span className="profile-handle">@{user.username}</span></div>
      </div>
      <span className="profile-rail-badge"><BadgeCheck size={13} /> Perfil da comunidade</span>
      <p>{profile?.professionalArea ?? user.profile?.professionalArea ?? 'Membro WindLab'}{profile?.experienceLevel ? ` · ${profile.experienceLevel === 'BEGINNER' ? 'Iniciante' : profile.experienceLevel === 'INTERMEDIATE' ? 'Intermédio' : profile.experienceLevel === 'ADVANCED' ? 'Avançado' : 'Profissional'}` : ''}</p>
      {profile?.bio && <p className="profile-rail-bio">{profile.bio}</p>}
      {profile?.location && <span className="profile-rail-location"><MapPin size={13} /> {profile.location}</span>}
      {profile?.performance && <div className="profile-rail-stats" aria-label="Desempenho na comunidade">
        <span><Code2 size={13} /><b>{profile.performance.postCount}</b><small>Posts</small></span>
        <span><BriefcaseBusiness size={13} /><b>{profile.performance.projectCount}</b><small>Projectos</small></span>
        <span><Users size={13} /><b>{profile.performance.connectionCount}</b><small>Ligações</small></span>
      </div>}
      {profile?.performance.learning && <div className="profile-rail-learning"><GraduationCap size={15} /><span>Nível {profile.performance.learning.number} · {profile.performance.learning.title}</span><b>{profile.performance.learning.totalXp} XP</b></div>}
      <button className="profile-rail-view" onClick={() => openProfile(user.username)}>Ver perfil público <ArrowRight size={14} /></button>
      <div className="profile-quick-links" aria-label="Contactos e redes">
        {user.email && <a href={`mailto:${user.email}`} aria-label="Enviar email" title="Email"><Mail size={15} /></a>}
        {profile?.websiteUrl && <a href={profile.websiteUrl} target="_blank" rel="noreferrer" aria-label="Abrir website" title="Website"><Globe2 size={15} /></a>}
        {profile?.githubUrl && <a href={profile.githubUrl} target="_blank" rel="noreferrer" aria-label="Abrir GitHub" title="GitHub"><Github size={15} /></a>}
        {profile?.linkedinUrl && <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" aria-label="Abrir LinkedIn" title="LinkedIn"><Linkedin size={15} /></a>}
      </div>
    </section>

    <section className="rail-card member-card">
      <div className="rail-heading"><h3>Membros recentes</h3><button onClick={() => onSelect('Explorar membros')}>Ver todos</button></div>
      {featuredMembers.map((member) => <button className="suggested-member suggested-member-link" key={member.id} onClick={() => openProfile(member.username)}>
        <div className="avatar">{member.photoUrl ? <img src={member.photoUrl} alt="" loading="lazy" /> : initials(member.fullName)}</div>
        <span><b>{member.fullName}</b><small>{member.professionalArea || `@${member.username}`}</small></span><ArrowRight size={15} />
      </button>)}
      {!featuredMembers.length && <p className="no-featured-members">Ainda não há outros membros.</p>}
    </section>

    <section className="rail-card recent-activity-card">
      <div className="rail-heading"><h3><Activity size={14} /> Actividade recente</h3><button onClick={() => onSelect('Comunidade')}>Ver feed</button></div>
      {posts.slice(0, 3).map((post) => <button className="recent-activity" key={post.id} onClick={() => onSelect('Comunidade')}>
        <span className="avatar">{post.author.photoUrl ? <img src={post.author.photoUrl} alt="" loading="lazy" /> : initials(post.author.fullName)}</span>
        <span><b>{post.author.fullName}</b><small>{categoryLabels[post.category]} · {postTime(post.createdAt)}</small></span>
        <Heart size={13} />
      </button>)}
    </section>
    <div className="rail-footer"><a href="#ajuda">Ajuda</a><a href="#privacidade">Privacidade</a><a href="#termos">Termos</a><span>© 2026 WindLab</span></div>
  </aside>
}
