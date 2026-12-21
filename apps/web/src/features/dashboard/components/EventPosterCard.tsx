import { CalendarDays, Pencil, Trash2 } from 'lucide-react'
import type { CommunityEvent } from '../hooks/useEvents'
import '../../../styles/event-posters.css'

export default function EventPosterCard({ event, onOpen, onEdit, onDelete, saving = false }: {
  event: CommunityEvent; onOpen: () => void; onEdit?: () => void; onDelete?: () => void; saving?: boolean
}) {
  const date = new Date(event.startsAt)
  return <article className="event-poster-card">
    <button type="button" className="event-poster-button" onClick={onOpen}>
      <span className="event-poster-image">{event.imageUrl ? <img src={event.imageUrl} alt="" loading="lazy" /> : <span className="event-poster-placeholder"><CalendarDays size={28} /><b>{date.getDate()}</b><small>{new Intl.DateTimeFormat('pt-AO', { month: 'short' }).format(date)}</small></span>}</span>
      <strong>{event.title}</strong>
    </button>
    {(onEdit || onDelete) && <div className="event-poster-actions">
      {onEdit && <button type="button" disabled={saving} onClick={onEdit} aria-label={'Editar ' + event.title}><Pencil size={15} /> Editar</button>}
      {onDelete && <button type="button" disabled={saving} onClick={onDelete} aria-label={'Eliminar ' + event.title}><Trash2 size={15} /> Eliminar</button>}
    </div>}
  </article>
}
