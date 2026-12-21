import { useState } from 'react'
import { ArrowLeft, ArrowRight, CreditCard, Mail, Phone, UserRound, AlignLeft } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { CommunityEvent, RegistrationDetails } from '../hooks/useEvents'

export default function EventRegistrationForm({ event, user, onCancel, onSubmit, error }: {
  event: CommunityEvent
  user: AuthUser
  onCancel: () => void
  onSubmit: (details: RegistrationDetails) => Promise<boolean>
  error: string
}) {
  const [details, setDetails] = useState<RegistrationDetails>({
    fullName: user.profile?.fullName ?? user.username, email: user.email, phone: '', notes: '',
  })
  const [busy, setBusy] = useState(false)

  return <form className="event-registration-form" onSubmit={async (submitEvent) => {
    submitEvent.preventDefault()
    if (busy) return
    setBusy(true)
    try { await onSubmit(details) } finally { setBusy(false) }
  }}>
    <div className="registration-intro">
      <span className="registration-kicker">PARTICIPANTE</span>
      <h3>Confirmar inscrição</h3>
      <p>Revê os teus dados e adiciona informações para o organizador, se necessário.</p>
    </div>
    <div className="registration-layout">
      <section className="registration-fields" aria-label="Dados do participante">
        <div className="registration-identity">
          <label><span>Nome completo</span><span className="registration-input"><UserRound size={17} aria-hidden="true" />
            <input required minLength={2} maxLength={160} value={details.fullName} onChange={(e) => setDetails({ ...details, fullName: e.target.value })} autoComplete="name" /></span></label>
          <label><span>Email</span><span className="registration-input"><Mail size={17} aria-hidden="true" />
            <input required type="email" maxLength={254} value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} autoComplete="email" /></span></label>
        </div>
        <label><span>Telefone <small>Opcional</small></span><span className="registration-input"><Phone size={17} aria-hidden="true" />
          <input type="tel" maxLength={40} value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} autoComplete="tel" placeholder="Número de telefone" /></span></label>
        <label><span>Informações complementares <small>Opcional</small></span>
          <span className="registration-input registration-textarea"><AlignLeft size={17} aria-hidden="true" />
            <textarea rows={4} maxLength={1000} value={details.notes} onChange={(e) => setDetails({ ...details, notes: e.target.value })} placeholder="Escreve uma nota para o organizador" /></span></label>
      </section>
      {event.isPaid && <aside className="event-payment-info" aria-label="Dados de pagamento">
        <span className="registration-payment-icon"><CreditCard size={19} aria-hidden="true" /></span>
        <h4>Pagamento</h4>
        <strong>{new Intl.NumberFormat('pt-AO').format(event.priceKz ?? 0)} Kz</strong>
        {event.paymentExpress && <div><span>Express</span><b>{event.paymentExpress}</b></div>}
        {event.paymentIban && <div><span>IBAN</span><b>{event.paymentIban}</b></div>}
        {!event.paymentExpress && !event.paymentIban && <p>O organizador ainda não indicou os dados de pagamento.</p>}
        <small>A inscrição não confirma a recepção do pagamento.</small>
      </aside>}
    </div>
    {error && <p role="alert" className="event-details-error">{error}</p>}
    <div className="event-registration-actions">
      <button type="button" disabled={busy} onClick={onCancel}><ArrowLeft size={16} /> Voltar</button>
      <button type="submit" className="project-details-open" disabled={busy}>{busy ? 'A inscrever...' : 'Confirmar inscrição'} <ArrowRight size={16} /></button>
    </div>
  </form>
}
