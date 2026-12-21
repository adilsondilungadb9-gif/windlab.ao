import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, Check, CheckCheck, ClipboardList, Heart, Link, Mail, MessageCircle, RefreshCw, UserRoundPlus, X, type LucideIcon } from 'lucide-react'
import { apiRequest } from '../../../services/apiClient'
import { postTime } from '../dashboard.utils'

type NotificationItem = { id: string; title: string; body: string; readAt: string | null; createdAt: string }

const notificationIcons: Record<string, LucideIcon> = {
  'Novo seguidor': UserRoundPlus,
  'Nova reacção': Heart,
  'Novo comentário': MessageCircle,
  'Pedido de ligação': Link,
  'Pedido de ligação aceite': Check,
  'Pedido de ligação actualizado': RefreshCw,
  'Nova candidatura a projecto': ClipboardList,
  'Candidatura aceite': Check,
  'Candidatura actualizada': RefreshCw,
  'Convite para projecto': Mail,
  'Convite aceite': Check,
  'Convite recusado': X,
}

function NotificationIcon({ title, unread }: { title: string; unread: boolean }) {
  const Icon = notificationIcons[title] ?? Bell
  return <span className="notification-icon" aria-hidden="true"><Icon size={18} strokeWidth={1.8} />{unread && <i />}</span>
}

export default function NotificationsMenu() {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); buttonRef.current?.focus() }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const refresh = useCallback(async (quiet = false) => {
    if (!quiet) { setLoading(true); setError('') }
    try {
      const { data } = await apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>('/notifications')
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
    } catch (cause) {
      if (!quiet) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as notificações.')
    } finally { if (!quiet) setLoading(false) }
  }, [])

  useEffect(() => {
    void refresh()
    const check = () => { if (document.visibilityState === 'visible') void refresh(true) }
    const timer = window.setInterval(check, 30000)
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [refresh])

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

  return <div className="notifications-menu" ref={menuRef}><button ref={buttonRef} type="button" className="icon-button notification-button" aria-label={`Notificações${unreadCount ? `, ${unreadCount} por ler` : ''}`} aria-expanded={open} aria-controls={open ? 'notification-popover' : undefined} onClick={toggle}><Bell size={20} strokeWidth={1.8} aria-hidden="true" />{unreadCount > 0 && <span className="notification-count" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>}</button>
    {open && <section id="notification-popover" className="notification-popover" aria-label="Notificações"><header><div><h2>Notificações</h2><span>{unreadCount ? `${unreadCount} por ler` : 'Tudo em dia'}</span></div><div className="notification-menu-actions">{unreadCount > 0 && <button onClick={() => void markAllRead()} aria-label="Marcar todas como lidas" title="Marcar todas como lidas"><CheckCheck size={15} /></button>}<button onClick={() => setOpen(false)} aria-label="Fechar"><X size={15} /></button></div></header>{error && <p className="notification-error" role="alert">{error}</p>}{loading ? <p className="notification-empty">A carregar...</p> : notifications.length ? <div className="notification-list">{notifications.map((item) => <article className={`notification-item ${item.readAt ? 'notification-read' : 'notification-unread'}`} key={item.id}><NotificationIcon title={item.title} unread={!item.readAt} /><div className="notification-copy"><b>{item.title}</b><p>{item.body}</p><small>{postTime(item.createdAt)}</small></div>{!item.readAt && <button className="notification-mark-read" onClick={() => void markRead(item.id)} aria-label="Marcar notificação como lida"><Check size={14} /></button>}</article>)}</div> : <p className="notification-empty">Ainda não tens notificações.</p>}</section>}
  </div>
}
