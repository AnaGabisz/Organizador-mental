import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import type { Recipe } from '../../lib/types'
import { ComidaHeader, bloqueios, tintFor, usePerfil } from './shared'

export default function Receitas() {
  const recipes = useCollection<Recipe>('recipes')
  const p = usePerfil()
  const nav = useNavigate()
  const max = parseInt(p.tmax, 10) || 30

  const vis: Recipe[] = []
  const hid: string[][] = []
  recipes.items.forEach((r) => {
    const w = bloqueios(r, p)
    if (w.length) hid.push(w)
    else vis.push(r)
  })
  const why = Array.from(new Set(hid.flat()))

  function nova() {
    const r: Recipe = { id: newId(), nome: 'Nova receita', tempo: 30, rende: 4, equip: 'Fogão', carne: false, alergenos: [], ingredientes: [{ q: null, u: '', n: '' }], passos: [''], macros: null }
    recipes.add(r)
    nav(`/comida/receitas/${r.id}?editar=1`)
  }

  const card = (r: Recipe) => (
    <Link key={r.id} to={`/comida/receitas/${r.id}`} style={{ background: tintFor(r.id), borderRadius: 20, padding: 14, minHeight: r.tempo >= 35 ? 170 : r.tempo >= 25 ? 140 : 118, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
      <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 8px', borderRadius: 8, background: 'rgba(255,255,255,.7)', alignSelf: 'flex-start' }}>
        {r.tempo} min{r.tempo > max ? ' · passa do seu tempo' : ''}
      </span>
      <span><b style={{ display: 'block', fontSize: 15, lineHeight: 1.2 }}>{r.nome}</b><span style={{ fontSize: 11.5 }}>rende {r.rende} · {r.equip}</span></span>
    </Link>
  )

  return (
    <div className="page">
      <ComidaHeader sub="suas receitas" />
      {hid.length > 0 && (
        <Link to="/comida/perfil" className="row" style={{ background: 'var(--soft)', borderRadius: 16, padding: '12px 14px', fontSize: 12.5, lineHeight: 1.4, alignItems: 'flex-start' }}>
          {Icon.ban()}
          <span>{hid.length} {hid.length === 1 ? 'receita escondida' : 'receitas escondidas'} pelo seu perfil ({why.join(', ')}). Toque pra ajustar.</span>
        </Link>
      )}
      {recipes.loaded && vis.length === 0 && <div className="empty">Nenhuma receita por aqui ainda.</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{vis.filter((_, i) => i % 2 === 0).map(card)}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{vis.filter((_, i) => i % 2 === 1).map(card)}</div>
      </div>
      <button className="btn dashed" onClick={nova}>{Icon.plus()} Nova receita</button>
    </div>
  )
}
