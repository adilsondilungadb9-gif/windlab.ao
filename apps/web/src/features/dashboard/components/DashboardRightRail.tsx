import { ArrowRight } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { MemberProfile } from '@windlab/shared'
import type { Post, Section } from '../dashboard.types'
import { categoryLabels, initials, postTime } from '../dashboard.utils'

export default function DashboardRightRail({ user, posts, members, onSelect }: { user: AuthUser; posts: Post[]; members: MemberProfile[]; onSelect: (section: Section) => void }) {
  const name = user.profile?.fullName ?? user.username
  const featuredMembers = members.filter((member) => member.username !== user.username).slice(0, 4)
  return <aside className="right-rail">
    <section className="profile-rail-card"><div className="profile-orbit"><div className="avatar avatar-user">{initials(name)}</div></div><h3>{name}</h3><span className="profile-handle">@{user.username}</span><p>{user.profile?.professionalArea ?? 'Membro WindLab'}</p><button onClick={() => { window.location.hash = `#/members/${encodeURIComponent(user.username)}` }}>Ver perfil <ArrowRight size={14} /></button></section>
    <section className="rail-card member-card"><div className="rail-heading"><h3>Membros em destaque</h3><button onClick={() => onSelect('Explorar membros')}>Ver todos</button></div>{featuredMembers.map((member) => <button className="suggested-member suggested-member-link" key={member.id} onClick={() => { window.location.hash = `#/members/${encodeURIComponent(member.username)}` }}><div className="avatar">{member.photoUrl ? <img src={member.photoUrl} alt="" loading="lazy" /> : initials(member.fullName)}</div><span><b>{member.fullName}</b><small>{member.professionalArea || `@${member.username}`}</small></span><ArrowRight size={15} /></button>)}{!featuredMembers.length && <p className="no-featured-members">Ainda não há outros membros.</p>}</section>
    <section className="rail-card recent-activity-card"><div className="rail-heading"><h3>Actividade recente</h3><button onClick={() => onSelect('Comunidade')}>Ver feed</button></div>{posts.slice(0, 3).map((post) => <button className="recent-activity" key={post.id} onClick={() => onSelect('Comunidade')}><span className={`avatar avatar-${initials(post.author.fullName).toLowerCase()}`}>{initials(post.author.fullName)}</span><span><b>{post.author.fullName}</b><small>{categoryLabels[post.category]} · {postTime(post.createdAt)}</small></span></button>)}</section>
    <div className="rail-footer"><a href="#ajuda">Ajuda</a><a href="#privacidade">Privacidade</a><a href="#termos">Termos</a><span>© 2026 WindLab</span></div>
  </aside>
}
