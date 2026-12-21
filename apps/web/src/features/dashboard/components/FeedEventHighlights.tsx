import { useState } from 'react'
import type { AuthUser } from '@windlab/shared'
import type { CommunityEvent, RegistrationDetails } from '../hooks/useEvents'
import EventDetailsDialog from './EventDetailsDialog'
import EventPosterCard from './EventPosterCard'

export default function FeedEventHighlights({ events, user, query, onRegister, error }: {
  events: CommunityEvent[]; user: AuthUser; query: string; onRegister: (event: CommunityEvent, details?: RegistrationDetails) => Promise<boolean>; error: string
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const upcoming = events.filter((event) => event.status === 'UPCOMING' && new Date(event.startsAt).getTime() >= Date.now()
    && `${event.title} ${event.category} ${event.location ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 5)
  const selected = events.find((event) => event.id === selectedId)
  if (!upcoming.length && !selected) return null
  return <section className="feed-event-highlights" aria-label="Actividades próximas">
    <header><div><span className="welcome-kicker">NA COMUNIDADE</span><h2>Actividades próximas</h2></div></header>
    <div className="event-poster-rail">{upcoming.map((event) => <EventPosterCard key={event.id} event={event} onOpen={() => setSelectedId(event.id)} />)}</div>
    {selected && <EventDetailsDialog event={selected} user={user} onClose={() => setSelectedId(null)} onRegister={onRegister} error={error} />}
  </section>
}
