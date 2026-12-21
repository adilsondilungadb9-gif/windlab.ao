import { useMemo, useRef, useState } from 'react'
import {
  CalendarDays, ChevronLeft, ChevronRight,
  ImagePlus, Pencil, Plus, Search, X,
} from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { CommunityEvent, EventDraft, RegistrationDetails } from '../hooks/useEvents'
import EventDetailsDialog from './EventDetailsDialog'
import EventPosterCard from './EventPosterCard'

const emptyDraft: EventDraft = {
  title: '', description: '', startsAt: '', location: '', meetingUrl: '', category: '',
  flyerData: '', maxAttendees: '', isPaid: false, priceKz: '', paymentExpress: '', paymentIban: '',
}

const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const localDateTime = (date: Date) => `${localDateKey(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
const eventDayKey = (value: string) => localDateKey(new Date(value))
const timeLabel = (value: string) => new Intl.DateTimeFormat('pt-AO', { hour: '2-digit', minute: '2-digit' }).format(new Date(value))

async function prepareFlyer(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Escolhe uma imagem JPEG, PNG ou WebP.')
  if (file.size > 12 * 1024 * 1024) throw new Error('O flyer deve ter menos de 12 MB antes da compressão.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) { bitmap.close(); throw new Error('Não foi possível preparar o flyer.') }
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  for (const quality of [0.86, 0.78, 0.7, 0.62, 0.54]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size > 2 * 1024 * 1024) continue
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Não foi possível ler o flyer.'))
      reader.onerror = () => reject(new Error('Não foi possível ler o flyer.'))
      reader.readAsDataURL(blob)
    })
  }
  throw new Error('Não foi possível comprimir o flyer para menos de 2 MB.')
}

function CalendarPanel({ events, selectedDay, onSelectDay, onCreate, canCreate }: {
  events: CommunityEvent[]; selectedDay: string; onSelectDay: (day: string) => void; onCreate: (day: string) => void; canCreate: boolean
}) {
  const [viewDate, setViewDate] = useState(() => new Date())
  const monthLabel = new Intl.DateTimeFormat('pt-AO', { month: 'long', year: 'numeric' }).format(viewDate)
  const today = localDateKey(new Date())
  const eventDays = useMemo(() => new Set(events.map((event) => eventDayKey(event.startsAt))), [events])
  const cells = useMemo(() => {
    const first = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1)
    const offset = (first.getDay() + 6) % 7
    const start = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1 - offset)
    const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate()
    return Array.from({ length: Math.ceil((offset + daysInMonth) / 7) * 7 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
  }, [viewDate])
  const dayEvents = events.filter((event) => eventDayKey(event.startsAt) === selectedDay)
  const selectedDateLabel = new Intl.DateTimeFormat('pt-AO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${selectedDay}T12:00:00`))

  const changeMonth = (delta: number) => setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1))
  const selectDay = (date: Date) => {
    const key = localDateKey(date)
    if (key < today) return
    onSelectDay(key)
    if (date.getMonth() !== viewDate.getMonth()) setViewDate(new Date(date.getFullYear(), date.getMonth(), 1))
  }

  return <aside className="events-calendar-card" aria-label="Calendário de actividades">
    <header className="events-calendar-heading">
      <div><span className="events-calendar-kicker">CALENDÁRIO</span><h3>{monthLabel}</h3></div>
      <div className="events-calendar-nav"><button type="button" onClick={() => changeMonth(-1)} aria-label="Mês anterior"><ChevronLeft size={16} /></button><button type="button" onClick={() => changeMonth(1)} aria-label="Mês seguinte"><ChevronRight size={16} /></button></div>
    </header>
    <div className="events-calendar-grid events-calendar-weekdays" aria-hidden="true">{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((label) => <span key={label}>{label}</span>)}</div>
    <div className="events-calendar-grid events-calendar-days">
      {cells.map((date) => {
        const key = localDateKey(date)
        const isPast = key < today
        return <button type="button" key={key} disabled={isPast} onClick={() => selectDay(date)} aria-pressed={selectedDay === key} aria-label={`${new Intl.DateTimeFormat('pt-AO', { dateStyle: 'full' }).format(date)}${eventDays.has(key) ? ', tem actividade' : ''}`} className={`events-calendar-day ${date.getMonth() !== viewDate.getMonth() ? 'is-outside' : ''} ${selectedDay === key ? 'is-selected' : ''} ${key === today ? 'is-today' : ''} ${eventDays.has(key) ? 'has-event' : ''}`}>
          {date.getDate()}{eventDays.has(key) && <i />}
        </button>
      })}
    </div>
    <div className="events-calendar-agenda">
      <div className="events-calendar-agenda-title"><CalendarDays size={15} /><span>{selectedDateLabel}</span></div>
      {dayEvents.length ? <ul>{dayEvents.map((event) => <li key={event.id}><time>{timeLabel(event.startsAt)}</time><span>{event.title}</span></li>)}</ul> : <p>Sem actividades marcadas para este dia.</p>}
    </div>
    {canCreate && <button className="events-calendar-create" type="button" onClick={() => onCreate(selectedDay)}><Plus size={15} /> Criar actividade nesta data</button>}
  </aside>
}

export default function EventsSection({ user, events, loading, saving, error, onRegister, onCreate, onUpdate, onDelete }: {
  user: AuthUser; events: CommunityEvent[]; loading: boolean; saving: boolean; error: string
  onRegister: (event: CommunityEvent, details?: RegistrationDetails) => Promise<boolean>; onCreate: (draft: EventDraft) => Promise<boolean>
  onUpdate: (id: string, draft: EventDraft) => Promise<boolean>; onDelete: (id: string) => Promise<boolean>
}) {
  const today = localDateKey(new Date())
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CommunityEvent | null>(null)
  const [draft, setDraft] = useState(emptyDraft)
  const [selectedDay, setSelectedDay] = useState(today)
  const [dayOnly, setDayOnly] = useState(false)
  const [showPast, setShowPast] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [flyerPreview, setFlyerPreview] = useState('')
  const [flyerError, setFlyerError] = useState('')
  const [flyerBusy, setFlyerBusy] = useState(false)
  const [validationError, setValidationError] = useState('')
  const errorRef = useRef<HTMLDivElement>(null)
  const isAdmin = user.role === 'ADMIN'
  const categories = useMemo(() => [...new Set(events.map((event) => event.category))].sort(), [events])
  const visibleEvents = useMemo(() => events.filter((event) => {
    const matchesPeriod = showPast ? new Date(event.startsAt).getTime() < Date.now() : new Date(event.startsAt).getTime() >= Date.now()
    const matchesDay = !dayOnly || eventDayKey(event.startsAt) === selectedDay
    const matchesCategory = !category || event.category === category
    const matchesSearch = `${event.title} ${event.description} ${event.location ?? ''}`.toLowerCase().includes(search.trim().toLowerCase())
    return matchesPeriod && matchesDay && matchesCategory && matchesSearch
  }), [events, dayOnly, selectedDay, category, search, showPast])
  const selectCalendarDay = (day: string) => { setSelectedDay(day); setDayOnly(true); setShowPast(false) }
  const detailsEvent = events.find((event) => event.id === detailsId)

  const openCreate = (day?: string) => {
    setEditingEvent(null)
    setDraft({ ...emptyDraft, startsAt: day ? `${day}T10:00` : '' })
    setFlyerPreview('')
    setFlyerError('')
    setValidationError('')
    setModalOpen(true)
  }
  const openEdit = (event: CommunityEvent) => {
    setEditingEvent(event)
    setDraft({
      title: event.title, description: event.description, startsAt: localDateTime(new Date(event.startsAt)),
      category: event.category, location: event.location ?? '', meetingUrl: event.meetingUrl ?? '',
      maxAttendees: event.maxAttendees === null ? '' : String(event.maxAttendees),
      isPaid: event.isPaid, priceKz: event.priceKz === null ? '' : String(event.priceKz), flyerData: '',
      paymentExpress: event.paymentExpress ?? '', paymentIban: event.paymentIban ?? '',
    })
    setFlyerPreview(event.imageUrl ?? '')
    setFlyerError('')
    setValidationError('')
    setModalOpen(true)
  }
  const deleteActivity = (event: CommunityEvent) => {
    if (window.confirm(`Eliminar “${event.title}” e o respectivo flyer? Esta acção é definitiva.`)) void onDelete(event.id)
  }
  const submit = async () => {
    if (saving || flyerBusy) return
    const missing: string[] = []
    if (draft.title.trim().length < 3) missing.push('nome com pelo menos 3 caracteres')
    if (draft.description.trim().length < 10) missing.push('descrição com pelo menos 10 caracteres')
    if (!draft.startsAt || !Number.isFinite(new Date(draft.startsAt).getTime()) || (!editingEvent && new Date(draft.startsAt).getTime() <= Date.now())) missing.push('data e hora válidas')
    if (draft.category.trim().length < 2) missing.push('categoria com pelo menos 2 caracteres')
    if (draft.isPaid && (!Number.isInteger(Number(draft.priceKz)) || Number(draft.priceKz) < 1 || Number(draft.priceKz) > 2_000_000_000)) missing.push('preço válido')
    if (draft.isPaid && !draft.paymentExpress.trim() && !draft.paymentIban.trim()) missing.push('número Express ou IBAN')
    if (draft.maxAttendees && (!Number.isInteger(Number(draft.maxAttendees)) || Number(draft.maxAttendees) < 1 || Number(draft.maxAttendees) > 100000)) missing.push('limite entre 1 e 100 000')
    if (draft.meetingUrl.trim()) {
      try { new URL(draft.meetingUrl.trim()) } catch { missing.push('ligação válida') }
    }
    if (missing.length) {
      setValidationError(`Preenche os seguintes campos: ${missing.join(', ')}.`)
      window.requestAnimationFrame(() => errorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
      return
    }
    setValidationError('')
    if (await (editingEvent ? onUpdate(editingEvent.id, draft) : onCreate(draft))) { setDraft(emptyDraft); setFlyerPreview(''); setModalOpen(false); setEditingEvent(null) }
    else window.requestAnimationFrame(() => errorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }
  const selectFlyer = async (file?: File) => {
    if (!file || flyerBusy) return
    setFlyerBusy(true)
    setFlyerError('')
    try {
      const data = await prepareFlyer(file)
      setDraft((current) => ({ ...current, flyerData: data, removeFlyer: false }))
      setFlyerPreview(data)
    } catch (cause) {
      setFlyerError(cause instanceof Error ? cause.message : 'Não foi possível preparar o flyer.')
    } finally { setFlyerBusy(false) }
  }
  const clearFlyer = () => { setDraft((current) => ({ ...current, flyerData: '', removeFlyer: true })); setFlyerPreview(''); setFlyerError('') }
  return <section className="section-view events-page">
    <div className="events-title-row"><div className="section-view-title"><span className="welcome-kicker">APRENDE E CONECTA-TE</span><h2>Actividades WindLab</h2><p>Encontros, conversas e momentos para crescer em conjunto.</p></div>{isAdmin && <button className="button button-primary project-create-action" onClick={() => openCreate()}><Plus size={15} /> Criar actividade</button>}</div>
    {error && <div className="empty-state" role="alert">{error}</div>}
    <div className="events-workspace">
      <CalendarPanel events={events} selectedDay={selectedDay} onSelectDay={selectCalendarDay} onCreate={openCreate} canCreate={isAdmin} />
      <main className="events-main-column">
        <div className="events-browse-toolbar">
          <label className="events-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar actividades" aria-label="Pesquisar actividades" /></label>
          <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filtrar por categoria">
            <option value="">Todas as categorias</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          {isAdmin && <button className="events-show-all" onClick={() => { setShowPast(!showPast); setDayOnly(false) }}>
            {showPast ? 'Próximas' : 'Anteriores'}
          </button>}
        </div>
        <header className="events-list-heading">
          <div>
            <span className="events-calendar-kicker">{dayOnly ? 'CALENDÁRIO' : 'WINDLAB COMMUNITY'}</span>
            <h3>{dayOnly ? new Intl.DateTimeFormat('pt-AO', { dateStyle: 'long' }).format(new Date(`${selectedDay}T12:00:00`)) : showPast ? 'Actividades anteriores' : 'Próximas actividades'}</h3>
          </div>
          {dayOnly && <button className="events-show-all" onClick={() => setDayOnly(false)}>Ver todas</button>}
        </header>
        {loading ? <div className="empty-state" role="status">A carregar actividades...</div>
          : visibleEvents.length ? <>
            <div className="event-poster-collection">
              <div className="event-poster-grid">{visibleEvents.map((event) => <EventPosterCard key={event.id} event={event}
                onOpen={() => setDetailsId(event.id)} saving={saving}
                onEdit={isAdmin ? () => openEdit(event) : undefined} onDelete={isAdmin ? () => deleteActivity(event) : undefined} />)}</div>
            </div>          </> : <div className="empty-state">{dayOnly || search || category ? 'Nenhuma actividade corresponde aos filtros.' : 'Ainda não há actividades futuras.'}</div>}
      </main>
    </div>
    {detailsEvent && <EventDetailsDialog event={detailsEvent} user={user} onClose={() => setDetailsId(null)} onRegister={onRegister} error={error} />}
    {modalOpen && <div className="modal-backdrop event-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving && !flyerBusy) setModalOpen(false) }}>
      <section className="compose-modal event-create-modal" role="dialog" aria-modal="true" aria-labelledby="event-modal-title">
        <div className="modal-heading"><div><span className="events-calendar-kicker">WINDLAB COMMUNITY</span><h2 id="event-modal-title">{editingEvent ? 'Editar actividade' : 'Criar actividade'}</h2></div><button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Fechar" disabled={saving || flyerBusy}><X size={18} /></button></div>
        <div className="event-form-layout">
          <div className="event-form-main">
            <label>Nome da actividade<input autoFocus maxLength={160} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Ex.: Meetup WindLab" /></label>
            <label>Descrição<textarea maxLength={5000} rows={4} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="O que vai acontecer? Para quem é a actividade?" /></label>
            <div className="event-form-row"><label>Data e hora<input type="datetime-local" min={editingEvent ? undefined : localDateTime(new Date())} value={draft.startsAt} onChange={(event) => { setDraft({ ...draft, startsAt: event.target.value }); if (event.target.value) setSelectedDay(event.target.value.slice(0, 10)) }} /></label><label>Categoria<input maxLength={80} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} placeholder="Workshop, meetup..." /></label></div>
            <div className="event-form-row"><label>Localização<input maxLength={200} value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="Online ou Luanda" /></label><label>Ligação do evento<input type="url" maxLength={500} value={draft.meetingUrl} onChange={(event) => setDraft({ ...draft, meetingUrl: event.target.value })} placeholder="https://..." /></label></div>
            <div className="event-form-row"><label>Limite de participantes <span className="event-field-optional">(opcional)</span><input type="number" min="1" max="100000" value={draft.maxAttendees} onChange={(event) => setDraft({ ...draft, maxAttendees: event.target.value })} placeholder="Sem limite" /></label>
              <fieldset className="event-price-field"><legend>Entrada</legend><div className="event-price-options"><label><input type="radio" name="event-price" checked={!draft.isPaid} onChange={() => setDraft({ ...draft, isPaid: false, priceKz: '' })} /> Gratuita</label><label><input type="radio" name="event-price" checked={draft.isPaid} onChange={() => setDraft({ ...draft, isPaid: true })} /> Paga</label></div>{draft.isPaid && <label className="event-price-input">Preço em Kz<input type="number" min="1" step="1" value={draft.priceKz} onChange={(event) => setDraft({ ...draft, priceKz: event.target.value })} placeholder="Ex.: 5000" /></label>}</fieldset>
            </div>
            {draft.isPaid && <div className="event-form-row">
              <label>Número Express<input maxLength={40} value={draft.paymentExpress} onChange={(event) => setDraft({ ...draft, paymentExpress: event.target.value })} placeholder="Ex.: 923 000 000" /></label>
              <label>IBAN<input maxLength={80} value={draft.paymentIban} onChange={(event) => setDraft({ ...draft, paymentIban: event.target.value })} placeholder="Ex.: AO06..." /></label>
            </div>}
          </div>
          <aside className="event-flyer-field"><span className="event-field-title">Flyer da actividade</span><p>Imagem JPEG, PNG ou WebP · até 12 MB antes da compressão.</p>
            {flyerPreview ? <div className="event-flyer-preview"><img src={flyerPreview} alt="Pré-visualização do flyer" /><button type="button" onClick={clearFlyer} aria-label="Remover flyer"><X size={15} /></button></div> : <label className="event-flyer-drop"><ImagePlus size={25} /><strong>{flyerBusy ? 'A preparar imagem...' : 'Adicionar flyer'}</strong><span>Seleccionar uma imagem</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={flyerBusy || saving} onChange={(event) => { void selectFlyer(event.target.files?.[0]); event.target.value = '' }} /></label>}
            {flyerError && <small className="event-flyer-error" role="alert">{flyerError}</small>}
            <div className="event-flyer-storage-note">O flyer será enviado para o Supabase Storage.</div>
          </aside>
        </div>
        {(validationError || error) && <div ref={errorRef} className="form-error event-modal-error" role="alert">{validationError || error}</div>}
        <footer className="event-modal-footer"><span>A actividade ficará visível para a comunidade.</span><button type="button" className="button button-primary" disabled={saving || flyerBusy} onClick={() => void submit()}>{saving ? 'A guardar...' : editingEvent ? 'Guardar alterações' : 'Publicar actividade'} {editingEvent ? <Pencil size={15} /> : <Plus size={15} />}</button></footer>
      </section>
    </div>}
  </section>
}
