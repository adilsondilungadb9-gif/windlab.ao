import { useState } from 'react'
import { Code2, ImagePlus, X } from 'lucide-react'

async function prepareCover(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Escolhe uma imagem JPEG, PNG ou WebP.')
  if (file.size > 12 * 1024 * 1024) throw new Error('A imagem deve ter até 12 MB.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) { bitmap.close(); throw new Error('Não foi possível preparar a capa.') }
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  for (const quality of [0.86, 0.75, 0.65, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size > 2 * 1024 * 1024) continue
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Não foi possível ler a capa.'))
      reader.onerror = () => reject(new Error('Não foi possível ler a capa.'))
      reader.readAsDataURL(blob)
    })
  }
  throw new Error('Não foi possível reduzir a capa para 2 MB.')
}

export function ProjectCover({ url, name }: { url?: string | null; name: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  return <span className="project-cover">
    {url && failedUrl !== url
      ? <img src={url} alt={`Capa de ${name}`} loading="lazy" onError={() => setFailedUrl(url)} />
      : <span className="project-cover-placeholder"><Code2 size={25} aria-hidden="true" /><span>{url ? 'Capa indisponível' : name}</span></span>}
  </span>
}

export function ProjectCoverPicker({ value, existingUrl, disabled, onChange, onRemove, onBusyChange }: {
  value?: string; existingUrl?: string | null; disabled: boolean; onChange: (value: string) => void; onRemove?: () => void; onBusyChange: (busy: boolean) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const select = async (file?: File) => {
    if (!file) return
    setBusy(true)
    onBusyChange(true)
    setError('')
    try { onChange(await prepareCover(file)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível preparar a capa.') }
    finally { setBusy(false); onBusyChange(false) }
  }
  return <div className="project-cover-picker">
    <span>Capa do projecto <small>Opcional</small></span>
    {(value || existingUrl) && <img className="project-cover-preview" src={value || existingUrl || ''} alt="Pré-visualização da capa" />}
    <div>
      <label className="project-cover-select">
        <ImagePlus size={16} /> {busy ? 'A preparar...' : value || existingUrl ? 'Alterar capa' : 'Adicionar imagem'}
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled || busy} onChange={(event) => { void select(event.target.files?.[0]); event.target.value = '' }} />
      </label>
      {(value || existingUrl) && <button type="button" className="outline-action" disabled={disabled || busy} onClick={() => onRemove ? onRemove() : onChange('')}><X size={14} /> Remover</button>}
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>
}
