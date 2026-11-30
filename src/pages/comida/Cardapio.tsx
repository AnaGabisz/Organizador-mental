import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, Sheet } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { DIAS_CURTOS, DIAS_LONGOS, iso, todayIso, weekDays, fromIso, addDays } from '../../lib/dates'
import type { MealPlanItem, Recipe, Refeicao } from '../../lib/types'
import { ComidaHeader, bloqueios, proteinaDe, usePerfil } from './shared'

const REF: [Refeicao, string][] = [['cafe', 'Café'], ['almoco', 'Almoço'], ['jantar', 'Jantar']]
const DIA_NOME: Record<string, string> = { Dom: 'domingo', Seg: 'segunda', Ter: 'terça', Qua: 'quarta', Qui: 'quinta', Sex: 'sexta', 'Sáb': 'sábado' }

export default function Cardapio() {
  const plan = useCollection<MealPlanItem>('meal_plan')
  const recipes = useCollection<Recipe>('recipes')
  const p = usePerfil()
  const [sel, setSel] = useState(todayIso())
  const [edit, setEdit] = useState<Refeicao | null>(null)
  const [texto, setTexto] = useState('')
  const days = weekDays(fromIso(sel))
  const weekKeys = days.map(iso)

  const item = (data: string, r: Refeicao) => plan.items.find((m) => m.data === data && m.refeicao === r)
  const recipeOf = (m?: MealPlanItem) => (m?.recipe_id ? recipes.items.find((x) => x.id === m.recipe_id) : undefined)

  // variedade da semana
  const count: Record<string, number> = {}
  plan.items.filter((m) => weekKeys.includes(m.data)).forEach((m) => {
    const r = recipeOf(m)
    const pr = r && proteinaDe(r)
    if (pr) count[pr] = (count[pr] ?? 0) + 1
  })
  const repetida = Object.entries(count).sort((a, b) => b[1] - a[1])[0]

  const tags = [p.dieta, ...p.alergias.map((a) => `Sem ${a.toLowerCase()}`), ...(p.naogosto.length ? [`Não gosta: ${p.naogosto.join(', ').toLowerCase()}`] : [])]
  const doDia = REF.map(([k]) => recipeOf(item(sel, k)))
  const tot = doDia.reduce((a, r) => (r?.macros ? { kcal: a.kcal + r.macros.kcal, p: a.p + r.macros.p, c: a.c + r.macros.c, g: a.g + r.macros.g } : a), { kcal: 0, p: 0, c: 0, g: 0 })

  function pick(recipe_id: string | null, txt: string | null) {
    if (!edit) return
    const m = item(sel, edit)
    if (!recipe_id && !txt) { if (m) plan.del(m.id) }
    else if (m) plan.patch(m.id, { recipe_id, texto: txt })
    else plan.add({ id: newId(), data: sel, refeicao: edit, recipe_id, texto: txt })
    setEdit(null)
    setTexto('')
  }

  const permitidas = recipes.items.filter((r) => bloqueios(r, p).length === 0)
  const current = edit ? item(sel, edit) : undefined

  return (
    <div className="page">
      <ComidaHeader sub="cardápio da semana" />
      <div className="chips">{tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>

      <div className="row" style={{ gap: 4 }}>
        <button className="icon-btn" style={{ width: 34, height: 52, borderRadius: 12 }} aria-label="Semana anterior" onClick={() => setSel(iso(addDays(fromIso(sel), -7)))}>{Icon.prev()}</button>
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 4 }}>
          {days.map((d) => {
            const k = iso(d)
            const on = k === sel
            const n = plan.items.filter((m) => m.data === k).length
            return (
              <button key={k} type="button" aria-pressed={on} aria-label={`${DIAS_LONGOS[d.getDay()]}, ${d.getDate()}`} onClick={() => setSel(k)}
                style={{ minHeight: 52, border: 0, borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, background: on ? 'var(--acc)' : '#fff', color: on ? '#fff' : 'var(--ink)' }}>
                <span style={{ fontSize: 10.5 }}>{DIAS_CURTOS[d.getDay()]}</span>
                <b style={{ fontSize: 15 }}>{d.getDate()}</b>
                <span className="dot" style={{ width: 4, height: 4, background: n ? (on ? '#fff' : 'var(--d3)') : 'transparent' }} />
              </button>
            )
          })}
        </div>
        <button className="icon-btn" style={{ width: 34, height: 52, borderRadius: 12 }} aria-label="Próxima semana" onClick={() => setSel(iso(addDays(fromIso(sel), 7)))}>{Icon.next()}</button>
      </div>

      <div className="card" style={{ padding: '4px 16px' }}>
        <div className="list">
          {REF.map(([k, label]) => {
            const m = item(sel, k)
            const r = recipeOf(m)
            const nome = r?.nome ?? m?.texto
            return (
              <div key={k} className="row" style={{ minHeight: 62 }}>
                <span className="muted" style={{ width: 58, fontSize: 12, fontWeight: 600 }}>{label}</span>
                {r ? (
                  <Link to={`/comida/receitas/${r.id}`} style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 14, display: 'block' }}>{r.nome}</b>
                    <span className="muted" style={{ fontSize: 11.5 }}>{r.tempo} min{p.macros && r.macros ? ` · ${r.macros.kcal} kcal` : ''}</span>
                  </Link>
                ) : (
                  <span style={{ flex: 1, fontSize: 14, fontWeight: nome ? 700 : 500, color: nome ? 'var(--ink)' : 'var(--mut)' }}>{nome ?? 'Livre'}</span>
                )}
                <button className="btn ghost sm" onClick={() => { setEdit(k); setTexto(m?.texto ?? '') }}>{nome ? 'Trocar' : 'Escolher'}</button>
              </div>
            )
          })}
        </div>
      </div>

      {p.macros && tot.kcal > 0 && (
        <div className="card pad" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', textAlign: 'center' }}>
          {[[tot.kcal, 'kcal'], [`${tot.p}g`, 'proteína'], [`${tot.c}g`, 'carbo'], [`${tot.g}g`, 'gordura']].map(([v, l]) => <div key={l}><b style={{ fontSize: 16 }}>{v}</b><div className="muted" style={{ fontSize: 10.5 }}>{l}</div></div>)}
        </div>
      )}

      {repetida && repetida[1] >= 4 && (
        <div className="row" style={{ background: 'var(--soft)', borderRadius: 16, padding: '12px 14px', alignItems: 'flex-start', fontSize: 12.5, lineHeight: 1.45 }}>
          {Icon.warn()}
          <span><b>{repetida[0][0].toUpperCase() + repetida[0].slice(1)} aparece {repetida[1]} vezes</b> nesta semana. Que tal variar uma refeição?</span>
        </div>
      )}

      <Link to="/comida/preparo" className="card pad between">
        <span><b style={{ fontSize: 14 }}>Dia de preparo · {DIA_NOME[p.dia] ?? 'domingo'}</b><br /><span className="muted" style={{ fontSize: 12 }}>Veja a ordem de cozinhar a semana em até {p.tempo}</span></span>
        <b style={{ color: 'var(--acc)' }}>Ver plano →</b>
      </Link>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={`${REF.find(([k]) => k === edit)?.[1] ?? ''} · ${DIAS_LONGOS[fromIso(sel).getDay()]}`}>
        <div className="card" style={{ padding: '4px 14px', maxHeight: '40dvh', overflowY: 'auto' }}>
          <div className="list">
            {permitidas.map((r) => (
              <button key={r.id} type="button" aria-pressed={current?.recipe_id === r.id} onClick={() => pick(r.id, null)} className="between" style={{ width: '100%', minHeight: 52, background: 'none', border: 0, textAlign: 'left', padding: 0 }}>
                <span><b style={{ fontSize: 14 }}>{r.nome}</b><br /><span className="muted" style={{ fontSize: 11.5 }}>{r.tempo} min · {r.equip}</span></span>
                {current?.recipe_id === r.id && <span style={{ color: 'var(--acc)' }}>{Icon.check()}</span>}
              </button>
            ))}
          </div>
        </div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); if (texto.trim()) pick(null, texto.trim()) }}>
          <input className="input" placeholder="Ou escreva, ex.: comer fora" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button className="btn sm" disabled={!texto.trim()}>Usar</button>
        </form>
        {current && <button className="btn danger" onClick={() => pick(null, null)}>Deixar livre</button>}
        <Link to="/comida/receitas" className="muted" style={{ fontSize: 12.5, textAlign: 'center' }}>Criar uma receita nova</Link>
      </Sheet>
    </div>
  )
}
