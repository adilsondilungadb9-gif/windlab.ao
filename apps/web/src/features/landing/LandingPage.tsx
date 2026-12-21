import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Code2, Compass, Github, Instagram, Linkedin, Menu, UserRound, Users, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import logoUrl from '../../assets/logo-mark.png'
import WindLabMark from '../../components/WindLabMark'
import { apiRequest } from '../../services/apiClient'

const links = ['Comunidade', 'Projectos', 'Sobre nós']
type RecentMember = { username: string; fullName: string; photoUrl: string | null }

function memberInitials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('')
}

function LandingMemberAvatar({ member }: { member: RecentMember }) {
  const [imageFailed, setImageFailed] = useState(false)
  return <a href={'#/members/' + encodeURIComponent(member.username)} className="landing-member-avatar"
    aria-label={'Ver perfil de ' + member.fullName} title={member.fullName}>
    {member.photoUrl && !imageFailed
      ? <img src={member.photoUrl} alt="" loading="lazy" onError={() => setImageFailed(true)} />
      : memberInitials(member.fullName)}
  </a>
}

function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [recentMembers, setRecentMembers] = useState<RecentMember[]>([])
  const closeMenu = () => setMenuOpen(false)

  useEffect(() => {
    let active = true
    apiRequest<{ members: RecentMember[] }>('/profiles/recent-members')
      .then(({ data }) => { if (active) setRecentMembers(data.members) })
      .catch(() => { if (active) setRecentMembers([]) })
    return () => { active = false }
  }, [])

  return (
    <main>
      <section className="hero" id="inicio">
        <div className="hero-glow glow-one" />
        <div className="hero-glow glow-two" />
        <div className="grid-texture" />
        <header className="topbar wrap">
          <a className="brand" href="#inicio" aria-label="WindLab, início" onClick={closeMenu}>
            <WindLabMark />
            <span className="brand-wordmark">windlab</span>
          </a>
          <nav className={menuOpen ? 'nav nav-open' : 'nav'} aria-label="Navegação principal">
            {links.map((link) => <a key={link} href={`#${link === 'Sobre nós' ? 'sobre' : link === 'Projectos' ? 'projectos' : 'comunidade'}`} onClick={closeMenu}>{link}</a>)}
          </nav>
          <div className="nav-actions">
            <a className="login-link" href="#entrar">Entrar</a>
            <a className="button button-small button-white" href="#/login">Entrar na comunidade <ArrowUpRight size={15} /></a>
          </div>
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}>{menuOpen ? <X /> : <Menu />}</button>
        </header>

        <div className="hero-content wrap">
          <div className="hero-copy">
            <div className="eyebrow"><span className="live-dot" /> A COMUNIDADE TECH DE ANGOLA</div>
            <h1>O futuro constrói-se <span>em comunidade.</span></h1>
            <p>Um lugar para aprender, partilhar ideias e transformar talento em projectos que fazem a diferença.</p>
            <div className="hero-buttons">
            <a className="button button-primary" href="#/register">Encontra o teu lugar <ArrowRight size={17} /></a>
              <a className="text-button" href="#sobre"><span className="play-icon"><ArrowDown size={15} /></span> Descobre a WindLab</a>
            </div>
            <div className="community-proof">
              <div className="avatars" aria-label="Membros mais recentes">
                {recentMembers.map((member) => <LandingMemberAvatar key={member.username + ':' + (member.photoUrl ?? '')} member={member} />)}
                {Array.from({ length: Math.max(0, 3 - recentMembers.length) }, (_, index) =>
                  <span className="landing-member-placeholder" key={'placeholder-' + index} aria-hidden="true"><UserRound size={16} /></span>)}
                <a className="landing-member-placeholder landing-member-join" href="#/register" aria-label="Juntar-se à comunidade" title="Juntar-se à comunidade">+</a>
              </div>
              <div><strong>Talento que cresce junto</strong><small>Feito por jovens, para jovens.</small></div>
            </div>
          </div>

          <div className="hero-art" aria-label="Ilustração abstracta de ideias ligadas em comunidade">
            <div className="orbit orbit-a" /><div className="orbit orbit-b" />
            <div className="art-core"><img className="core-logo-image" src={logoUrl} alt="Símbolo da WindLab" /></div>
            <div className="float-card card-code"><Code2 size={18} /><span><b>Uma ideia</b><small>pode mudar tudo</small></span></div>
            <div className="float-card card-people"><Users size={18} /><span><b>Juntos</b><small>vamos mais longe</small></span></div>
            <div className="float-card card-explore"><Compass size={19} /></div>
            <div className="art-caption">IDEIAS EM MOVIMENTO <span>·</span> ANGOLA, PARA O MUNDO</div>
          </div>
        </div>
        <a className="scroll-cue" href="#sobre"><span /> DESCOBRE MAIS</a>
      </section>

      <section className="intro" id="sobre">
        <div className="wrap intro-inner">
          <div className="section-label"><span>01</span> / UM ESPAÇO PARA CRESCER</div>
          <div className="intro-copy"><h2>Não precisas de ter<br />tudo resolvido. <span>Só de começar.</span></h2><p>A WindLab liga pessoas curiosas e criativas. Partilhamos o que sabemos, aprendemos o que ainda não sabemos e construímos coisas que ainda não existem.</p></div>
          <div className="intro-stats"><div><strong>01</strong><span>Comunidade aberta</span></div><div><strong>∞</strong><span>Possibilidades reais</span></div><a href="#comunidade" aria-label="Conhece a comunidade"><ArrowDown size={18} /></a></div>
        </div>
      </section>

      <section className="pillars" id="comunidade">
        <div className="wrap">
          <div className="section-label"><span>02</span> / O QUE PODES FAZER</div>
          <div className="pillar-heading"><h2>Aprender. Conectar.<br /><span>Construir.</span></h2><p>O próximo passo da tua jornada começa com uma boa conversa.</p></div>
          <div className="pillar-grid" id="projectos">
            <article className="pillar-card"><span className="card-number">01</span><div className="pillar-icon icon-blue"><Users size={21} /></div><h3>Encontra a tua tribo</h3><p>Conhece pessoas com interesses parecidos e profissionais que já trilharam o teu caminho.</p><a href="#juntar">Explorar comunidade <ArrowRight size={15} /></a></article>
            <article className="pillar-card"><span className="card-number">02</span><div className="pillar-icon icon-violet"><Code2 size={21} /></div><h3>Constrói em conjunto</h3><p>Tira as tuas ideias do papel. Encontra colaboradores e dá vida a projectos com impacto.</p><a href="#juntar">Ver projectos <ArrowRight size={15} /></a></article>
            <article className="pillar-card"><span className="card-number">03</span><div className="pillar-icon icon-orange"><BookOpen size={21} /></div><h3>Aprende sem parar</h3><p>Partilha o que sabes, faz perguntas e cresce com uma comunidade que se apoia.</p><a href="#juntar">Descobrir actividades <ArrowRight size={15} /></a></article>
          </div>
        </div>
      </section>

      <section className="join" id="juntar"><div className="join-glow" /><div className="wrap join-inner"><div className="section-label"><span>03</span> / O TEU LUGAR É AQUI</div><h2>As melhores ideias<br />não se constroem <span>sozinhas.</span></h2><p>O teu próximo capítulo começa com uma comunidade.</p><a className="button button-primary" href="#/register">Quero fazer parte <ArrowRight size={17} /></a><small>Uma comunidade aberta a quem quer aprender e contribuir.</small></div></section>

      <footer className="footer" id="entrar"><div className="wrap footer-main"><div className="footer-brand"><a className="brand" href="#inicio"><WindLabMark /><span className="brand-wordmark">windlab</span></a><p>Talento local. Ideias sem fronteiras.</p><div className="socials"><a href="https://www.instagram.com/" aria-label="Instagram"><Instagram size={17} /></a><a href="https://www.linkedin.com/" aria-label="LinkedIn"><Linkedin size={17} /></a><a href="https://github.com/" aria-label="GitHub"><Github size={17} /></a></div></div><div className="footer-col"><h4>COMUNIDADE</h4><a href="#comunidade">Sobre a WindLab</a><a href="#projectos">Projectos</a><a href="#juntar">Actividades</a></div><div className="footer-col"><h4>DESCOBRE</h4><a href="#projectos">Para membros</a><a href="#projectos">Para parceiros</a><a href="#juntar">Fala connosco</a></div><div className="footer-note"><span>FEITO COM INTENÇÃO, EM ANGOLA</span><p>Um espaço para as ideias<br />que vão moldar o amanhã.</p><a href="#inicio">Voltar ao início ↑</a></div></div><div className="wrap footer-bottom"><span>© 2026 WindLab Community</span><span>Aprender juntos muda tudo.</span></div><div className="footer-wordmark" aria-hidden="true">windlab</div></footer>
    </main>
  )
}

export default LandingPage
