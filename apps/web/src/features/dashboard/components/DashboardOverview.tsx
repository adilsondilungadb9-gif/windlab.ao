import { Inbox, Send, UsersRound } from 'lucide-react'

type Props = { received: number; sent: number; connected: number }

export default function DashboardOverview({ received, sent, connected }: Props) {
  const items = [
    { label: 'Pedidos recebidos', value: received, icon: Inbox },
    { label: 'Pedidos enviados', value: sent, icon: Send },
    { label: 'A tua rede', value: connected, icon: UsersRound },
  ]

  return <section className="dashboard-overview" aria-label="Resumo das ligações">
    {items.map(({ label, value, icon: Icon }) => <article className="dashboard-overview-card" key={label}>
      <span className="dashboard-overview-icon"><Icon size={16} aria-hidden="true" /></span>
      <span className="dashboard-overview-label">{label}</span>
      <strong>{value.toLocaleString('pt-PT')}</strong>
    </article>)}
  </section>
}
