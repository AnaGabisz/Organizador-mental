import { Link } from 'react-router-dom'
import { Icon } from '../components/ui'
import { useAuth } from '../lib/auth'
import { CATALOGO, THEMES } from '../lib/themes'

export default function Temas() {
  const { profile, updateProfile } = useAuth()
  const sel = profile?.tema ?? 0
  const cur = THEMES[sel] ?? THEMES[0]
  const prev = ['Treino · 7h', 'Daily da squad · 10h', 'Almoço · 12h30', 'Aula · 19h30']

  return (
    <div className="page" style={{ gap: 16 }}>
      <Link to="/" className="row muted" style={{ fontSize: 13, fontWeight: 700, gap: 6 }}>{Icon.back()} Início</Link>
      <div>
        <div className="sub">personalizar</div>
        <h1 className="h1">Sua vibe</h1>
        <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>O tema muda as cores do organizador inteiro.</div>
      </div>

      <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="between"><span className="lb">Prévia · {cur.nome}</span><span style={{ width: 30, height: 30, borderRadius: 15, background: 'var(--acc)' }} /></div>
        {prev.map((t, i) => (
          <div key={t} style={{ background: cur.claras[i], borderRadius: 10, padding: '8px 12px', fontSize: 12.5, fontWeight: 700 }}>{t}</div>
        ))}
      </div>

      <h2 className="h2">Paletas</h2>
      <div className="tiles" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
        {THEMES.map((t, i) => (
          <button key={t.nome} type="button" aria-pressed={i === sel} onClick={() => updateProfile({ tema: i })}
            style={{ textAlign: 'left', borderRadius: 18, padding: 12, background: '#fff', border: `2px solid ${i === sel ? t.acc : 'transparent'}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ display: 'flex', height: 34, borderRadius: 10, overflow: 'hidden' }}>
              {[t.bg, t.claras[0], t.claras[1], t.fortes[0], t.fortes[1]].map((c, k) => <span key={k} style={{ flex: 1, background: c }} />)}
            </span>
            <span><b style={{ display: 'block', fontSize: 13.5, color: '#1E1E1E' }}>{t.nome}</b><span style={{ fontSize: 11, color: '#55524E' }}>{t.vibe}</span></span>
          </button>
        ))}
      </div>

      <div>
        <h2 className="h2">Cores livres</h2>
        <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>Estas ficam disponíveis pra pintar cada compromisso, em qualquer tema.</div>
      </div>
      <div className="card" style={{ padding: 14, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(30px, 1fr))', gap: 8 }}>
        {CATALOGO.map((c) => <span key={c} style={{ aspectRatio: '1', borderRadius: '50%', background: c, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.08)' }} />)}
      </div>
    </div>
  )
}
