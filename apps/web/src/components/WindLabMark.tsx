import logoUrl from '../assets/logo-mark.png'

function WindLabMark({ className = '' }: { className?: string }) {
  return <span className={`brand-mark brand-mark-image ${className}`} aria-hidden="true"><img src={logoUrl} alt="" /></span>
}

export default WindLabMark
