import { useEffect, useRef, useState } from 'react'
import { CalendarDays, Clock3, ExternalLink, MapPin, Users, X } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { CommunityEvent, RegistrationDetails } from '../hooks/useEvents'
import EventRegistrationForm from './EventRegistrationForm'

const statusLabels: Record<CommunityEvent['status'], string> = {
  DRAFT: 'Rascunho', UPCOMING: 'Agendada', COMPLETED: 'Concluída', CANCELLED: 'Cancelada',
}

export default function EventDetailsDialog({ event, user, onClose, onRegister, error = '' }: {
  event: CommunityEvent; user: AuthUser; onClose: () => void; onRegister: (event: CommunityEvent, details?: RegistrationDetails) => Promise<boolean>; error?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<'details' | 'register' | 'cancel'>('details')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const date = new Date(event.startsAt)
  const full = event.maxAttendees !== null && event.registrationsCount >= event.maxAttendees
  const past = date.getTime() < Date.now()
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { if (element?.open) element.close() }
  }, [])
  useEffect(() => { dialog.current?.scrollTo({ top: 0 }) }, [event.id])

  return <dialog ref={dialog} className={`project-details-dialog event-details-dialog ${mode !== 'details' ? 'event-registration-dialog' : ''}`} aria-labelledby="event-details-title"
    onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
    {mode === 'details' ? <header className="project-details-hero">
      {event.imageUrl && <div className="project-details-backdrop" aria-hidden="true"><img src={event.imageUrl} alt="" /></div>}
      <button type="button" className="project-details-close" onClick={onClose} aria-label="Fechar detalhes" autoFocus><X size={19} /></button>
      <div className="project-details-intro">
        <div className="project-details-poster">{event.imageUrl ? <img src={event.imageUrl} alt={'Flyer de ' + event.title} /> : <CalendarDays size={40} aria-hidden="true" />}</div>
        <div className="project-details-heading">
          <span className="project-details-category">{event.category}</span>
          <h2 id="event-details-title">{event.title}</h2>
          <div className="project-details-labels"><span><CalendarDays size={14} /> {new Intl.DateTimeFormat('pt-AO', { dateStyle: 'medium' }).format(date)}</span>
            <span><Clock3 size={14} /> {new Intl.DateTimeFormat('pt-AO', { hour: '2-digit', minute: '2-digit' }).format(date)}</span>
            <span>{event.isPaid ? 'Kz ' + new Intl.NumberFormat('pt-AO').format(event.priceKz ?? 0) : 'Gratuita'}</span></div>
          {mode === 'details' && <button type="button" className="project-details-open" disabled={past || event.status !== 'UPCOMING' || (full && !event.registeredByMe)} onClick={() => { setFormError(''); setMode(event.registeredByMe ? 'cancel' : 'register'); dialog.current?.scrollTo({ top: 0 }) }}>
            {past ? 'Actividade terminada' : full && !event.registeredByMe ? 'Lotada' : event.registeredByMe ? 'Cancelar inscrição' : 'Inscrever-me'}</button>}
        </div>
      </div>
    </header> : <header className="registration-event-header">
      <div className="registration-event-image">{event.imageUrl ? <img src={event.imageUrl} alt="" /> : <CalendarDays size={24} aria-hidden="true" />}</div>
      <div><span className="registration-kicker">WINDLAB · ACTIVIDADES</span><h2 id="event-details-title">{event.title}</h2>
        <p><CalendarDays size={14} aria-hidden="true" /> {new Intl.DateTimeFormat('pt-AO', { dateStyle: 'medium', timeStyle: 'short' }).format(date)}</p></div>
      <button type="button" className="project-details-close" onClick={onClose} aria-label="Fechar inscrição" autoFocus><X size={18} /></button>
    </header>}
    <div className="project-details-body">
      {mode === 'register' ? <EventRegistrationForm event={event} user={user} error={formError}
        onCancel={() => { setMode('details'); setFormError('') }}
        onSubmit={async (details) => {
          const success = await onRegister(event, details)
          if (success) { setMode('details'); setFormError('') }
          else setFormError('Não foi possível concluir a inscrição. Verifica os dados e tenta novamente.')
          return success
        }} />
      : mode === 'cancel' ? <section className="event-registration-form">
        <h3>Cancelar inscrição?</h3><p>O teu lugar ficará disponível para outra pessoa.</p>
        {formError && <p role="alert" className="event-details-error">{formError}</p>}
        <div className="event-registration-actions"><button type="button" disabled={busy} onClick={() => setMode('details')}>Voltar</button>
          <button type="button" className="project-details-open" disabled={busy} onClick={async () => {
            setBusy(true)
            try {
              if (await onRegister(event)) { setMode('details'); setFormError('') }
              else setFormError('Não foi possível cancelar a inscrição.')
            } finally { setBusy(false) }
          }}>Confirmar cancelamento</button></div>
      </section> : <>
      <section className="project-details-section"><h3>Sobre a actividade</h3><p className="project-details-description">{event.description}</p></section>
      <section className="project-details-section"><h3>Informações</h3>
        <dl className="event-details-facts">
          <div><dt><CalendarDays size={16} /> Data</dt><dd>{new Intl.DateTimeFormat('pt-AO', { dateStyle: 'full' }).format(date)}</dd></div>
          <div><dt><Clock3 size={16} /> Hora</dt><dd>{new Intl.DateTimeFormat('pt-AO', { hour: '2-digit', minute: '2-digit' }).format(date)}</dd></div>
          <div><dt>Estado</dt><dd>{statusLabels[event.status]}</dd></div>
          <div><dt>Entrada</dt><dd>{event.isPaid ? 'Paga · Kz ' + new Intl.NumberFormat('pt-AO').format(event.priceKz ?? 0) : 'Gratuita'}</dd></div>
          <div><dt><MapPin size={16} /> Localização</dt><dd>{event.location || 'Não indicada'}</dd></div>
          <div><dt><Users size={16} /> Participantes</dt><dd>{event.maxAttendees === null ? event.registrationsCount + ' inscrições · sem limite' : event.registrationsCount + ' / ' + event.maxAttendees + ' lugares'}</dd></div>
          {event.meetingUrl && <div><dt>Ligação</dt><dd><a className="project-details-meeting" href={event.meetingUrl} target="_blank" rel="noreferrer">Abrir ligação <ExternalLink size={15} /></a></dd></div>}
        </dl>
      </section>
      {error && <p className="event-details-error" role="alert">{error}</p>}
      </>}
    </div>
  </dialog>
}
