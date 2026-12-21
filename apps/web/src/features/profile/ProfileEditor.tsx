import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Camera, Check, Trash2 } from 'lucide-react'
import type { ExperienceLevel, MemberProfile } from '@windlab/shared'
import { apiRequest, ApiRequestError } from '../../services/apiClient'

const experienceLabels: Record<ExperienceLevel, string> = {
  BEGINNER: 'Iniciante', INTERMEDIATE: 'Intermédio', ADVANCED: 'Avançado', PROFESSIONAL: 'Profissional',
}

type SaveSection = 'details' | 'about' | 'social' | 'photo'
type EditableProfile = Pick<MemberProfile, 'fullName' | 'username' | 'professionalArea' | 'experienceLevel' | 'location' | 'bio' | 'contactEmail' | 'websiteUrl' | 'githubUrl' | 'linkedinUrl' | 'instagramUrl'>
type ProfilePatch = Partial<EditableProfile> & { skills?: string[] }

async function prepareProfilePhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Escolhe uma imagem JPEG, PNG ou WebP.')
  if (file.size > 8 * 1024 * 1024) throw new Error('A imagem deve ter menos de 8 MB.')
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height))
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) { bitmap.close(); throw new Error('Não foi possível preparar esta imagem.') }
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  for (const quality of [0.84, 0.74, 0.64, 0.54]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size > 350 * 1024) continue
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Não foi possível ler a imagem.'))
      reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'))
      reader.readAsDataURL(blob)
    })
  }
  throw new Error('Não foi possível comprimir a imagem o suficiente. Escolhe uma imagem mais simples.')
}

function ProfileEditor({ onSaved }: { onSaved: () => Promise<void> }) {
  const [profile, setProfile] = useState<MemberProfile | null>(null)
  const [skills, setSkills] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<SaveSection | null>(null)
  const [error, setError] = useState('')
  const [savedSection, setSavedSection] = useState<SaveSection | null>(null)

  useEffect(() => {
    let active = true
    apiRequest<{ profile: MemberProfile }>('/profiles/me')
      .then(({ data }) => { if (active) { setProfile(data.profile); setSkills(data.profile.skills.join(', ')) } })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o perfil.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const saveFields = async (event: FormEvent<HTMLFormElement>, section: Exclude<SaveSection, 'photo'>, payload: ProfilePatch) => {
    event.preventDefault()
    if (!profile || saving) return
    setSaving(section); setError(''); setSavedSection(null)
    try {
      const { data } = await apiRequest<{ profile: MemberProfile }>('/profiles/me', {
        method: 'PATCH', body: JSON.stringify(payload),
      })
      setProfile((current) => current ? section === 'details'
        ? { ...current, fullName: data.profile.fullName, username: data.profile.username, professionalArea: data.profile.professionalArea, experienceLevel: data.profile.experienceLevel, location: data.profile.location }
        : section === 'about'
          ? { ...current, bio: data.profile.bio }
          : { ...current, contactEmail: data.profile.contactEmail, websiteUrl: data.profile.websiteUrl, githubUrl: data.profile.githubUrl, linkedinUrl: data.profile.linkedinUrl, instagramUrl: data.profile.instagramUrl }
        : current)
      if (section === 'about') setSkills(data.profile.skills.join(', '))
      await onSaved()
      setSavedSection(section)
    } catch (cause) {
      if (cause instanceof ApiRequestError) {
        const validation = Array.isArray(cause.details) ? cause.details.map((item) => {
          if (!item || typeof item !== 'object' || !('message' in item)) return ''
          const detail = item as { field?: string; message: string }
          return `${detail.field ? `${detail.field}: ` : ''}${detail.message}`
        }).filter(Boolean).join(' ') : ''
        setError(validation || cause.message)
      } else setError('Não foi possível guardar esta parte do perfil.')
    } finally { setSaving(null) }
  }

  const choosePhoto = async (file?: File) => {
    if (!file || !profile || saving) return
    setSaving('photo'); setError(''); setSavedSection(null)
    try {
      const photoData = await prepareProfilePhoto(file)
      const { data } = await apiRequest<{ photoUrl: string }>('/profiles/me/photo', {
        method: 'POST', body: JSON.stringify({ photoData }),
      })
      setProfile((current) => current ? { ...current, photoUrl: data.photoUrl } : current)
      // The upload response already contains the persisted URL; refreshing the
      // session is unrelated and must not make a successful upload look failed.
      setSavedSection('photo')
      void onSaved().catch(() => undefined)
    } catch (cause) {
      setError(cause instanceof ApiRequestError ? cause.message : cause instanceof Error ? cause.message : 'Não foi possível adicionar esta fotografia.')
    } finally { setSaving(null) }
  }

  const removePhoto = async () => {
    if (!profile?.photoUrl || saving) return
    setSaving('photo'); setError(''); setSavedSection(null)
    try {
      await apiRequest('/profiles/me', { method: 'PATCH', body: JSON.stringify({ photoUrl: null }) })
      setProfile((current) => current ? { ...current, photoUrl: null } : current)
      setSavedSection('photo')
      void onSaved().catch(() => undefined)
    } catch (cause) {
      setError(cause instanceof ApiRequestError ? cause.message : 'Não foi possível remover a fotografia.')
    } finally { setSaving(null) }
  }

  if (loading) return <div className="profile-loading" role="status">A carregar o teu perfil...</div>
  if (!profile) return <div className="profile-alert" role="alert">{error || 'Perfil indisponível.'}</div>

  const initials = profile.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')
  const field = (key: keyof EditableProfile, label: string, placeholder = '', type = 'text') => (
    <label className="profile-field" key={key}>
      <span>{label}</span>
      <input type={type} value={String(profile[key] ?? '')} placeholder={placeholder} onChange={(event) => setProfile({ ...profile, [key]: event.target.value })} />
    </label>
  )
  const sectionFeedback = (section: SaveSection) => savedSection === section && <span className="profile-section-saved" role="status"><Check size={14} /> Guardado</span>
  const saveButton = (section: Exclude<SaveSection, 'photo'>, label: string) => (
    <button className="button button-primary" type="submit" disabled={saving !== null}>
      {saving === section ? 'A guardar...' : label}
    </button>
  )
  const sectionHeading = (title: string, description: string): ReactNode => <div className="profile-section-heading"><div><h3>{title}</h3><p>{description}</p></div></div>

  return (
    <section className="profile-editor profile-editor-simple" aria-labelledby="profile-editor-title">
      <header className="profile-editor-heading">
        <span className="welcome-kicker">A TUA CONTA</span>
        <h2 id="profile-editor-title">Editar perfil</h2>
        <p>Atualiza apenas o que quiseres. Cada secção é guardada separadamente.</p>
      </header>

      {error && <div className="profile-alert" role="alert">{error}</div>}

      <section className="profile-edit-section profile-photo-section" aria-labelledby="profile-photo-title">
        {sectionHeading('Fotografia', 'A imagem é atualizada de forma independente.')}
        <div className="profile-photo-picker">
          <div className="profile-photo-preview">
            {profile.photoUrl ? <img src={profile.photoUrl} alt={`Fotografia de ${profile.fullName}`} /> : initials}
          </div>
          <div className="profile-photo-copy">
            <strong id="profile-photo-title">Fotografia de perfil</strong>
            <span>JPEG, PNG ou WebP · até 8 MB. A imagem será ajustada automaticamente.</span>
            <div className="profile-photo-actions">
              <label className="profile-photo-button">
                <Camera size={15} /> {saving === 'photo' ? 'A guardar...' : profile.photoUrl ? 'Trocar fotografia' : 'Adicionar fotografia'}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={saving !== null} onChange={(event) => { void choosePhoto(event.target.files?.[0]); event.target.value = '' }} />
              </label>
              {profile.photoUrl && <button type="button" className="profile-photo-remove" disabled={saving !== null} onClick={() => void removePhoto()}><Trash2 size={14} /> Remover</button>}
              {sectionFeedback('photo')}
            </div>
          </div>
        </div>
      </section>

      <section className="profile-edit-section" aria-label="Dados principais">
        {sectionHeading('Dados principais', 'O nome e a área que aparecem no teu perfil público.')}
        <form onSubmit={(event) => void saveFields(event, 'details', {
          fullName: profile.fullName,
          username: profile.username,
          professionalArea: profile.professionalArea,
          experienceLevel: profile.experienceLevel,
          location: profile.location,
        })}>
          <div className="profile-form-grid">
            {field('fullName', 'Nome completo', 'O teu nome')}
            {field('username', 'Nome de utilizador', 'adiel')}
            {field('professionalArea', 'Área profissional', 'Ex.: Desenvolvimento web')}
            <label className="profile-field">
              <span>Nível de experiência</span>
              <select value={profile.experienceLevel ?? ''} onChange={(event) => setProfile({ ...profile, experienceLevel: (event.target.value || null) as ExperienceLevel | null })}>
                <option value="">Seleccionar</option>
                {Object.entries(experienceLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
            </label>
            {field('location', 'Localização', 'Ex.: Luanda, Angola')}
          </div>
          <div className="profile-section-footer">{sectionFeedback('details')}{saveButton('details', 'Guardar dados')}</div>
        </form>
      </section>

      <section className="profile-edit-section" aria-label="Apresentação e competências">
        {sectionHeading('Apresentação', 'Conta à comunidade o que fazes e no que gostarias de colaborar.')}
        <form onSubmit={(event) => void saveFields(event, 'about', {
          bio: profile.bio,
          skills: skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        })}>
          <label className="profile-field profile-wide">
            <span>Sobre ti</span>
            <textarea rows={4} maxLength={500} value={profile.bio ?? ''} placeholder="Escreve uma breve apresentação." onChange={(event) => setProfile({ ...profile, bio: event.target.value || null })} />
          </label>
          <label className="profile-field profile-wide">
            <span>Competências e tecnologias</span>
            <input value={skills} placeholder="React, Figma, Comunicação" onChange={(event) => setSkills(event.target.value)} />
            <small className="profile-field-hint">Separa cada competência por vírgula.</small>
          </label>
          <div className="profile-section-footer">{sectionFeedback('about')}{saveButton('about', 'Guardar apresentação')}</div>
        </form>
      </section>

      <section className="profile-edit-section" aria-label="Contactos e redes sociais">
        {sectionHeading('Contactos e redes sociais', 'Escolhe quais ligações queres mostrar no teu perfil público.')}
        <form onSubmit={(event) => void saveFields(event, 'social', {
          contactEmail: profile.contactEmail,
          websiteUrl: profile.websiteUrl,
          githubUrl: profile.githubUrl,
          linkedinUrl: profile.linkedinUrl,
          instagramUrl: profile.instagramUrl,
        })}>
          <div className="profile-form-grid">
            {field('contactEmail', 'Email de contacto público', 'nome@exemplo.com', 'email')}
            {field('instagramUrl', 'Instagram', 'https://instagram.com/teu-perfil', 'url')}
            {field('githubUrl', 'GitHub', 'https://github.com/teu-perfil', 'url')}
            {field('linkedinUrl', 'LinkedIn', 'https://linkedin.com/in/teu-perfil', 'url')}
            {field('websiteUrl', 'Website', 'https://teu-site.com', 'url')}
          </div>
          <div className="profile-section-footer">{sectionFeedback('social')}{saveButton('social', 'Guardar contactos')}</div>
        </form>
      </section>
    </section>
  )
}

export default ProfileEditor
