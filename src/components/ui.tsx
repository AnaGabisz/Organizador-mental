import { useEffect, useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'

const P = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }

export const Icon = {
  home: () => <svg {...P}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>,
  agenda: () => <svg {...P}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>,
  treino: () => <svg {...P}><path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" /></svg>,
  comida: () => <svg {...P}><path d="M3 12h18a9 9 0 0 1-18 0zM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4" /></svg>,
  estudos: () => <svg {...P}><path d="M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h14" /></svg>,
  grana: () => <svg {...P}><path d="M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-4v4M16 13h2" /></svg>,
  plus: () => <svg {...P} strokeWidth={2.2}><path d="M12 5v14M5 12h14" /></svg>,
  back: () => <svg {...P} strokeWidth={2.2} width={16} height={16}><path d="M15 6l-6 6 6 6" /></svg>,
  prev: () => <svg {...P} strokeWidth={2.2}><path d="M15 6l-6 6 6 6" /></svg>,
  next: () => <svg {...P} strokeWidth={2.2}><path d="M9 6l6 6-6 6" /></svg>,
  check: () => <svg {...P} strokeWidth={3} width={14} height={14}><path d="M5 12l5 5 9-10" /></svg>,
  trash: () => <svg {...P} width={18} height={18}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>,
  palette: () => <svg {...P}><path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A4.7 4.7 0 0 0 21 9.8C21 6 17 3 12 3z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7" r="1" /></svg>,
  user: () => <svg {...P} width={16} height={16} strokeWidth={2}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>,
  star: () => <svg {...P}><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" /></svg>,
  warn: () => <svg {...P}><path d="M12 3l9 16H3z" /><path d="M12 10v4M12 17h.01" /></svg>,
  ban: () => <svg {...P} width={18} height={18}><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></svg>,
  pencil: () => <svg {...P} width={18} height={18}><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" /></svg>,
  bell: () => <svg {...P}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" /></svg>,
  logout: () => <svg {...P} width={18} height={18}><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></svg>
}

const NAV: [string, string, () => ReactNode][] = [
  ['/', 'Início', Icon.home],
  ['/agenda', 'Agenda', Icon.agenda],
  ['/treino', 'Treino', Icon.treino],
  ['/comida', 'Comida', Icon.comida],
  ['/estudos', 'Estudos', Icon.estudos],
  ['/financas', 'Grana', Icon.grana]
]

export function BottomNav() {
  return (
    <nav className="nav" aria-label="Menu principal">
      <div className="nav-in">
        {NAV.map(([to, label, I]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span>{I()}</span>
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export function SideNav({ onSignOut }: { onSignOut: () => void }) {
  return (
    <aside className="side" aria-label="Menu principal">
      <span className="brand">Solaris</span>
      {NAV.map(([to, label, I]) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
          {I()}
          {label === 'Grana' ? 'Finanças' : label}
        </NavLink>
      ))}
      <NavLink to="/retrospectiva" className={({ isActive }) => (isActive ? 'active' : '')}>{Icon.star()}Retrospectiva</NavLink>
      <span className="spacer" />
      <NavLink to="/notificacoes" className={({ isActive }) => (isActive ? 'active' : '')}>{Icon.bell()}Notificações</NavLink>
      <NavLink to="/temas" className={({ isActive }) => (isActive ? 'active' : '')}>{Icon.palette()}Sua vibe</NavLink>
      <button type="button" onClick={onSignOut}>{Icon.logout()}Sair</button>
    </aside>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grip" />
        <div className="between">
          <h2 className="h2" style={{ fontSize: 19 }}>{title}</h2>
          <button className="btn soft sm" onClick={onClose}>Fechar</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Chips<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o} type="button" className="chip" aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  )
}

export function MultiChips({ options, value, onChange }: { options: readonly string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="chips">
      {options.map((o) => {
        const on = value.includes(o)
        return (
          <button key={o} type="button" className="chip" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}>{o}</button>
        )
      })}
    </div>
  )
}

export function Check({ on, onToggle, label, square }: { on: boolean; onToggle: () => void; label: string; square?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} className={'check' + (square ? ' sq' : '')} onClick={onToggle}>
      {on ? Icon.check() : null}
    </button>
  )
}

/** Mensagem curta no rodapé que some sozinha. */
export function useToast() {
  const [msg, setMsg] = useState<{ text: string; action?: ReactNode } | null>(null)
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 4000)
    return () => clearTimeout(t)
  }, [msg])
  const node = msg ? (
    <div className="toast" role="status">
      <span>{msg.text}</span>
      {msg.action}
    </div>
  ) : null
  return { show: (text: string, action?: ReactNode) => setMsg({ text, action }), node }
}

export function ErrorBar() {
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    const h = (e: Event) => setErr((e as CustomEvent<string>).detail)
    window.addEventListener('org-error', h)
    return () => window.removeEventListener('org-error', h)
  }, [])
  useEffect(() => {
    if (!err) return
    const t = setTimeout(() => setErr(null), 6000)
    return () => clearTimeout(t)
  }, [err])
  if (!err) return null
  return <div className="error-bar" role="alert">Não consegui salvar agora ({err}). Confira a internet e tente de novo.</div>
}

export function Tabs({ items }: { items: [string, string][] }) {
  return (
    <div className="seg" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0,1fr))` }}>
      {items.map(([to, label]) => (
        <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? 'on' : '')}>{label}</NavLink>
      ))}
    </div>
  )
}
