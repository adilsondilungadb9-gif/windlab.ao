import { useCallback, useEffect, useState } from 'react'
import { Bell, Check, CheckCheck, X } from 'lucide-react'
import { apiRequest } from '../../../services/apiClient'
import { postTime } from '../dashboard.utils'

type NotificationItem = { id: string; title: string; body: string; readAt: string | null; createdAt: string }

export default function NotificationsMenu() {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = await apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications')
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as notificações.')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const markRead = async (notificationId: string) => {
    const notification = notifications.find((item) => item.id === notificationId)
    if (!notification || notification.readAt) return
    try {
      await apiRequest<{ read: boolean }>(`/notifications/${notificationId}/read`, { method: 'PATCH' })
      const now = new Date().toISOString()
      setNotifications((current) => current.map((item) => item.id === notificationId ? { ...item, readAt: now } : item))
      setUnreadCount((count) => Math.max(0, count - 1))
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível marcar como lida.') }
  }

  const markAllRead = async () => {
    try {
      await apiRequest<{ read: boolean }>('/notifications/read-all', { method: 'PATCH' })
      const now = new Date().toISOString()
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? now })))
      setUnreadCount(0)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível marcar como lidas.') }
  }

  const toggle = () => {
    setOpen((current) => !current)
    if (!open) void refresh()
  }

  return <div className="notifications-menu"><button className="icon-button notification-button" aria-label={`Notificações${unreadCount ? `, ${unreadCount} por ler` : ''}`} aria-expanded={open} onClick={toggle}><Bell size={17} />{unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}</button>
    {open && <><button className="notification-dismiss" aria-label="Fechar notificações" onClick={() => setOpen(false)} /><section className="notification-popover" aria-label="Notificações"><header><div><h2>Notificações</h2><span>{unreadCount ? `${unreadCount} por ler` : 'Tudo em dia'}</span></div><div className="notification-menu-actions">{unreadCount > 0 && <button onClick={() => void markAllRead()} aria-label="Marcar todas como lidas"><CheckCheck size={15} /></button>}<button onClick={() => setOpen(false)} aria-label="Fechar"><X size={15} /></button></div></header>{error && <p className="notification-error" role="alert">{error}</p>}{loading ? <p className="notification-empty">A carregar...</p> : notifications.length ? <div className="notification-list">{notifications.map((item) => <article className={`notification-item ${item.readAt ? 'notification-read' : 'notification-unread'}`} key={item.id}><span className="notification-dot" /><div className="notification-copy"><b>{item.title}</b><p>{item.body}</p><small>{postTime(item.createdAt)}</small></div>{!item.readAt && <button className="notification-mark-read" onClick={() => void markRead(item.id)} aria-label="Marcar notificação como lida"><Check size={14} /></button>}</article>)}</div> : <p className="notification-empty">Ainda não tens notificações.</p>}</section></>}
  </div>
}
