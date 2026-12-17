import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { ExperienceLevel, MemberProfile } from '@windlab/shared'
import { apiRequest, ApiRequestError } from '../../services/apiClient'
import '../../styles/profile.css'

const experienceLabels: Record<ExperienceLevel, string> = {
  BEGINNER: 'Iniciante', INTERMEDIATE: 'Intermédio', ADVANCED: 'Avançado', PROFESSIONAL: 'Profissional',
}

function ProfileEditor({ onSaved }: { onSaved: () => Promise<void> }) {
  const [profile, setProfile] = useState<MemberProfile | null>(null)
  const [skills, setSkills] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest<{ profile: MemberProfile }>('/profiles/me')
      .then(({ data }) => { if (active) { setProfile(data.profile); setSkills(data.profile.skills.join(', ')) } })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o perfil.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile) return
    setSaving(true); setError(''); setSuccess(false)
    const optionalUrl = (value: string) => value.trim() || null
    try {
      const { data } = await apiRequest<{ profile: MemberProfile }>('/profiles/me', {
        method: 'PATCH',
        body: JSON.stringify({
          username: profile.username, fullName: profile.fullName, bio: profile.bio,
          photoUrl: optionalUrl(profile.photoUrl ?? ''), professionalArea: optionalUrl(profile.professionalArea ?? ''),
          experienceLevel: profile.experienceLevel, location: optionalUrl(profile.location ?? ''),
          websiteUrl: optionalUrl(profile.websiteUrl ?? ''), githubUrl: optionalUrl(profile.githubUrl ?? ''),
          linkedinUrl: optionalUrl(profile.linkedinUrl ?? ''),
          skills: skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        }),
      })
      setProfile(data.profile); setSkills(data.profile.skills.join(', ')); await onSaved(); setSuccess(true)
    } catch (cause) {
      setError(cause instanceof ApiRequestError ? cause.message : 'Não foi possível guardar as alterações.')
    } finally { setSaving(false) }
  }

  if (loading) return <div className="profile-loading" role="status">A carregar o teu perfil...</div>
  if (!profile) return <div className="profile-alert" role="alert">{error || 'Perfil indisponível.'}</div>

  const field = (key: keyof MemberProfile, label: string, placeholder = '', type = 'text') => <label className="profile-field" key={key}><span>{label}</span><input type={type} value={String(profile[key] ?? '')} placeholder={placeholder} onChange={(event) => setProfile({ ...profile, [key]: event.target.value })} /></label>

  return <section className="profile-editor">
    <div className="profile-intro"><div className="profile-avatar">{profile.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')}</div><div><span className="welcome-kicker">O TEU ESPAÇO NA COMUNIDADE</span><h2>Perfil de membro</h2><p>Ajuda outros membros a conhecerem o teu trabalho e os teus interesses.</p></div></div>
    <form onSubmit={save}>
      <div className="profile-form-grid">{field('fullName', 'Nome completo', 'O teu nome')}{field('username', 'Nome de utilizador', 'adiel')}{field('professionalArea', 'Área profissional', 'Ex.: Desenvolvimento web')}
        <label className="profile-field"><span>Nível de experiência</span><select value={profile.experienceLevel ?? ''} onChange={(event) => setProfile({ ...profile, experienceLevel: (event.target.value || null) as ExperienceLevel | null })}><option value="">Seleccionar</option>{Object.entries(experienceLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        {field('location', 'Localização', 'Ex.: Luanda, Angola')}{field('photoUrl', 'URL da fotografia', 'https://...', 'url')}{field('websiteUrl', 'Website', 'https://...', 'url')}{field('githubUrl', 'GitHub', 'https://github.com/...', 'url')}{field('linkedinUrl', 'LinkedIn', 'https://linkedin.com/in/...', 'url')}
      </div>
      <label className="profile-field profile-wide"><span>Sobre ti</span><textarea rows={4} maxLength={500} value={profile.bio ?? ''} placeholder="Conta à comunidade o que fazes e o que procuras aprender." onChange={(event) => setProfile({ ...profile, bio: event.target.value || null })} /></label>
      <label className="profile-field profile-wide"><span>Competências e tecnologias <small>separadas por vírgulas</small></span><input value={skills} placeholder="React, Figma, Comunicação, Gestão de projectos" onChange={(event) => setSkills(event.target.value)} /></label>
      {error && <div className="profile-alert" role="alert">{error}</div>}{success && <div className="profile-success" role="status">Perfil actualizado com sucesso.</div>}
      <div className="profile-form-footer"><span>Estas etiquetas ajudam a encontrar pessoas com interesses e competências em comum.</span><button className="button button-primary" type="submit" disabled={saving}>{saving ? 'A guardar...' : 'Guardar perfil'}</button></div>
    </form>
  </section>
}

export default ProfileEditor
