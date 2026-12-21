import { Check, Clock3, ExternalLink, Inbox, Send, UserRoundCheck, UserRoundMinus, Users, X } from 'lucide-react'
import { useState } from 'react'
import type { MemberConnection } from '../dashboard.types'
import { initials, postTime } from '../dashboard.utils'

type Tab = 'received' | 'sent' | 'connected'
type ConnectionLists = { received: MemberConnection[]; sent: MemberConnection[]; connected: MemberConnection[] }

const tabs: { id: Tab; label: string; icon: typeof Inbox }[] = [
  { id: 'received', label: 'Recebidos', icon: Inbox },
  { id: 'sent', label: 'Enviados', icon: Send },
  { id: 'connected', label: 'A minha rede', icon: Users },
]

export default function ConnectionsSection({ connections, loading, saving, error, onDecide, onRemove, onExplore }: {
  connections: ConnectionLists
  loading: boolean
  saving: boolean
  error: string
  onDecide: (id: string, status: 'ACCEPTED' | 'REJECTED') => Promise<boolean>
  onRemove: (id: string) => Promise<boolean>
  onExplore: () => void
}) {
  const [tab, setTab] = useState<Tab>('received')
  const active = connections[tab]
  const count = (value: number) => value.toLocaleString('pt-PT')

  return (
    <section className="section-view connections-section" aria-labelledby="connections-title">
      <header className="connections-heading">
        <div className="section-view-title">
          <span className="welcome-kicker">A TUA REDE</span>
          <h2 id="connections-title">Ligações</h2>
          <p>Gere os teus pedidos e mantém contacto com a comunidade WindLab.</p>
        </div>
        <button className="connections-discover" type="button" onClick={onExplore}>
          <Users size={16} /> Descobrir membros
        </button>
      </header>

      <div className="connection-tabs" role="tablist" aria-label="Tipos de ligação">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            id={`connections-tab-${id}`}
            className={tab === id ? 'connection-tab-active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls="connections-panel"
            onClick={() => setTab(id)}
          >
            <Icon size={16} aria-hidden="true" />
            <span className="connection-tab-label">{label}</span>
            <span className="connection-tab-count">{count(connections[id].length)}</span>
          </button>
        ))}
      </div>

      {error && <div className="empty-state connection-error" role="alert">{error}</div>}

      <div
        className="connections-panel"
        id="connections-panel"
        role="tabpanel"
        aria-labelledby={`connections-tab-${tab}`}
        aria-live="polite"
      >
        {loading ? (
          <div className="connections-feedback" role="status">
            <span className="connection-feedback-icon"><Users size={19} /></span>
            <b>A carregar ligações</b>
            <span>Estamos a atualizar a tua rede.</span>
          </div>
        ) : active.length ? (
          <div className="connections-list">
            {active.map((connection) => {
              const profileHref = `#/members/${encodeURIComponent(connection.person.username)}`
              return (
                <article className="connection-card" key={connection.id}>
                  <a className="connection-profile" href={profileHref} aria-label={`Ver perfil de ${connection.person.fullName}`}>
                    <div className="avatar connection-avatar">
                      {connection.person.photoUrl
                        ? <img src={connection.person.photoUrl} alt="" loading="lazy" />
                        : initials(connection.person.fullName)}
                    </div>
                  </a>

                  <div className="connection-person">
                    <a className="connection-name" href={profileHref}>{connection.person.fullName}</a>
                    <span className="connection-handle">@{connection.person.username}</span>
                    {connection.person.professionalArea && <span className="connection-area">{connection.person.professionalArea}</span>}
                    <span className="connection-meta">
                      {tab === 'connected'
                        ? <><UserRoundCheck size={14} /> Na tua rede</>
                        : <><Clock3 size={14} /> Pedido {tab === 'received' ? 'recebido' : 'enviado'} {postTime(connection.createdAt)}</>}
                    </span>
                  </div>

                  <div className="connection-actions">
                    <a className="outline-action connection-view-profile" href={profileHref}>
                      Ver perfil <ExternalLink size={14} aria-hidden="true" />
                    </a>
                    {tab === 'received' ? (
                      <>
                        <button className="outline-action connection-reject" type="button" disabled={saving} onClick={() => void onDecide(connection.id, 'REJECTED')}>
                          <X size={15} aria-hidden="true" /> <span>Recusar</span>
                        </button>
                        <button className="button button-primary" type="button" disabled={saving} onClick={() => void onDecide(connection.id, 'ACCEPTED')}>
                          <Check size={15} aria-hidden="true" /> Aceitar
                        </button>
                      </>
                    ) : (
                      <button
                        className="outline-action connection-remove"
                        type="button"
                        disabled={saving}
                        onClick={() => void onRemove(connection.id)}
                      >
                        <UserRoundMinus size={15} aria-hidden="true" />
                        <span>{tab === 'sent' ? 'Cancelar pedido' : 'Remover ligação'}</span>
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="connections-feedback">
            <span className="connection-feedback-icon">
              {tab === 'received' ? <Inbox size={19} /> : tab === 'sent' ? <Send size={19} /> : <Users size={19} />}
            </span>
            <b>{tab === 'received' ? 'Sem pedidos por responder' : tab === 'sent' ? 'Ainda não enviaste pedidos' : 'A tua rede começa aqui'}</b>
            <span>{tab === 'received'
              ? 'Quando alguém quiser ligar-se a ti, o pedido aparece nesta lista.'
              : tab === 'sent'
                ? 'Podes encontrar pessoas da comunidade e enviar-lhes um pedido de ligação.'
                : 'Liga-te a outros membros para começares a construir a tua rede.'}</span>
            <button className="button button-primary" type="button" onClick={onExplore}>Explorar membros</button>
          </div>
        )}
      </div>
    </section>
  )
}
