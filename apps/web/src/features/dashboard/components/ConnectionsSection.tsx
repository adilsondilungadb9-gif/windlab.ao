import { useState } from 'react'
import { Check, ExternalLink, UserRoundMinus, X } from 'lucide-react'
import type { MemberConnection } from '../dashboard.types'
import { initials, postTime } from '../dashboard.utils'

type Tab = 'received' | 'sent' | 'connected'

export default function ConnectionsSection({ connections, loading, saving, error, onDecide, onRemove }: {
  connections: { received: MemberConnection[]; sent: MemberConnection[]; connected: MemberConnection[] }
  loading: boolean; saving: boolean; error: string
  onDecide: (id: string, status: 'ACCEPTED' | 'REJECTED') => Promise<boolean>
  onRemove: (id: string) => Promise<boolean>
}) {
  const [tab, setTab] = useState<Tab>('received')
  const active = connections[tab]
  const labels: Record<Tab, string> = { received: 'Recebidos', sent: 'Enviados', connected: 'Ligados' }
  return <section className="section-view"><div className="section-view-title"><span className="welcome-kicker">A TUA REDE</span><h2>Ligações entre membros</h2><p>Constrói a tua rede e acompanha os pedidos de ligação.</p></div><div className="connection-tabs">{(['received', 'sent', 'connected'] as const).map((item) => <button className={tab === item ? 'connection-tab-active' : ''} key={item} onClick={() => setTab(item)}>{labels[item]} <span>{connections[item].length}</span></button>)}</div>{error && <div className="empty-state" role="alert">{error}</div>}{loading ? <div className="empty-state">A carregar ligações...</div> : active.length ? <div className="connections-list">{active.map((connection) => <article className="connection-card" key={connection.id}><div className="avatar connection-avatar">{connection.person.photoUrl ? <img src={connection.person.photoUrl} alt="" /> : initials(connection.person.fullName)}</div><div className="connection-person"><b>{connection.person.fullName}</b><small>@{connection.person.username}{connection.person.professionalArea ? ` · ${connection.person.professionalArea}` : ''}</small><span>{tab === 'connected' ? 'Ligados' : `Pedido ${tab === 'received' ? 'recebido' : 'enviado'} ${postTime(connection.createdAt)}`}</span></div><div className="connection-actions"><button className="outline-action" onClick={() => { window.location.hash = `#/members/${encodeURIComponent(connection.person.username)}` }}>Perfil <ExternalLink size={13} /></button>{tab === 'received' ? <><button className="outline-action connection-reject" disabled={saving} onClick={() => void onDecide(connection.id, 'REJECTED')}><X size={14} /> Rejeitar</button><button className="button button-primary" disabled={saving} onClick={() => void onDecide(connection.id, 'ACCEPTED')}><Check size={14} /> Aceitar</button></> : <button className="outline-action connection-remove" disabled={saving} onClick={() => void onRemove(connection.id)}><UserRoundMinus size={14} /> {tab === 'sent' ? 'Cancelar pedido' : 'Remover ligação'}</button>}</div></article>)}</div> : <div className="empty-state">{tab === 'received' ? 'Não tens pedidos de ligação por responder.' : tab === 'sent' ? 'Ainda não enviaste pedidos de ligação.' : 'A tua rede ainda está vazia.'}</div>}</section>
}
