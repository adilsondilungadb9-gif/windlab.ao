import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import type { AuthUser, ExperienceLevel } from '@windlab/shared'
import { apiRequest, ApiRequestError } from '../../services/apiClient'
import WindLabMark from '../../components/WindLabMark'

type AuthMode = 'login' | 'register'

const experienceOptions: { value: ExperienceLevel; label: string }[] = [
  { value: 'BEGINNER', label: 'Iniciante' },
  { value: 'INTERMEDIATE', label: 'Intermédio' },
  { value: 'ADVANCED', label: 'Avançado' },
  { value: 'PROFESSIONAL', label: 'Profissional' },
]

function AuthPage({ mode, onAuthenticated }: { mode: AuthMode; onAuthenticated: (user: AuthUser) => void }) {
  const isRegister = mode === 'register'
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [professionalArea, setProfessionalArea] = useState('Desenvolvimento Web')
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('BEGINNER')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const body = isRegister
        ? { fullName, username, email, password, professionalArea, experienceLevel }
        : { identifier: email, password }
      const { data } = await apiRequest<{ user: AuthUser }>(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      onAuthenticated(data.user)
    } catch (requestError) {
      if (requestError instanceof ApiRequestError) {
        const validationDetails = Array.isArray(requestError.details)
          ? requestError.details.flatMap((detail) => {
            if (typeof detail !== 'object' || detail === null || !('message' in detail)) return []
            const fieldLabels: Record<string, string> = {
              fullName: 'Nome completo', username: 'Nome de utilizador', email: 'Email',
              password: 'Palavra-passe', identifier: 'Email ou nome de utilizador',
              professionalArea: 'Área de interesse', experienceLevel: 'Nível',
            }
            const field = 'field' in detail ? fieldLabels[String(detail.field)] ?? String(detail.field) : ''
            return [field ? `${field}: ${String(detail.message)}` : String(detail.message)]
          })
          : []
        setError([requestError.message, ...validationDetails].join(' '))
      } else {
        setError('Não foi possível enviar os dados. Tenta novamente.')
      }
    } finally {
      setLoading(false)
    }
  }

  return <main className="auth-screen">
    <section className="auth-form-side">
      <header className="auth-top"><a className="brand auth-brand" href="#inicio" aria-label="WindLab, início"><WindLabMark /><span className="brand-wordmark">windlab</span></a><a className="auth-back" href="#inicio"><ArrowLeft size={15} /> Voltar à WindLab</a></header>
      <div className="auth-layout">
        <section className="auth-panel" aria-labelledby="auth-title"><div className="auth-panel-heading"><span className="auth-kicker">WINDLAB COMMUNITY</span><h1 id="auth-title">{isRegister ? 'Cria a tua conta' : 'Bem-vindo de volta'}</h1><p>{isRegister ? 'Começa a tua jornada com a WindLab.' : 'Entra para continuares a tua jornada.'}</p></div>
          <form className="auth-form" onSubmit={submit}>
            {isRegister && <>
              <label>Nome completo<input autoComplete="name" required minLength={2} maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Como te chamam?" /></label>
              <label>Nome de utilizador<input autoComplete="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9._]{3,24}" value={username} onChange={(event) => setUsername(event.target.value.toLowerCase())} placeholder="ex.: adilson.buca" /><small>3 a 24 letras, números, pontos ou underscores.</small></label>
            </>}
            <label>{isRegister ? 'Email' : 'Email ou nome de utilizador'}<input type={isRegister ? 'email' : 'text'} autoComplete={isRegister ? 'email' : 'username'} required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder={isRegister ? 'tu@exemplo.com' : 'tu@exemplo.com ou adiel'} /></label>
            <label>Palavra-passe<div className="auth-password-field"><input type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 10 : 1} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? 'Pelo menos 10 caracteres' : 'A tua palavra-passe'} /><button className="auth-password-toggle" type="button" aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'} onClick={() => setShowPassword((current) => !current)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{isRegister && <small>Usa pelo menos 10 caracteres.</small>}</label>
            {isRegister && <div className="auth-select-row"><label>Área de interesse<select value={professionalArea} onChange={(event) => setProfessionalArea(event.target.value)}><option>Desenvolvimento Web</option><option>Desenvolvimento Mobile</option><option>Backend</option><option>Frontend</option><option>Engenharia Informática</option><option>Redes e Sistemas</option><option>Cibersegurança</option><option>Inteligência Artificial</option><option>UI/UX Design</option><option>Design Gráfico</option><option>Outra área tecnológica</option></select></label><label>Nível<select value={experienceLevel} onChange={(event) => setExperienceLevel(event.target.value as ExperienceLevel)}>{experienceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label></div>}
            {error && <div className="auth-error" role="alert">{error}</div>}
            <button className="auth-submit" disabled={loading} type="submit">{loading ? <><LoaderCircle className="auth-spinner" size={17} /> A processar...</> : <>{isRegister ? 'Criar conta' : 'Entrar'} <ArrowRight size={16} /></>}</button>
          </form>
          <p className="auth-switch">{isRegister ? 'Já tens uma conta?' : 'Ainda não tens conta?'} <a href={isRegister ? '#/login' : '#/register'}>{isRegister ? 'Entrar' : 'Criar conta'}</a></p>
        </section>
      </div>
      <footer className="auth-footer"><span>© 2026 WindLab Community</span><span>Talento local. Ideias sem fronteiras.</span></footer>
    </section>
    <aside className="auth-art" aria-hidden="true" />
  </main>
}

export default AuthPage
