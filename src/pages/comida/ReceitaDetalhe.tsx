import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Chips, Icon, MultiChips, Sheet, useToast } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { DIAS_CURTOS, iso, weekDays } from '../../lib/dates'
import type { Ingrediente, MealPlanItem, Recipe, Refeicao } from '../../lib/types'
import { bloqueios, fmtQ, tintFor, usePerfil } from './shared'

const EQUIPS = ['Fogão', 'Forno', 'Air fryer', 'Panela de pressão', 'Micro-ondas', 'Sem fogo']
const ALERG = ['Lactose', 'Ovo', 'Glúten', 'Amendoim', 'Frutos do mar']
const REF: [Refeicao, string][] = [['cafe', 'Café'], ['almoco', 'Almoço'], ['jantar', 'Jantar']]

export default function ReceitaDetalhe() {
  const { id } = useParams()
  const [qs, setQs] = useSearchParams()
  const nav = useNavigate()
  const recipes = useCollection<Recipe>('recipes')
  const plan = useCollection<MealPlanItem>('meal_plan')
  const p = usePerfil()
  const toast = useToast()
  const [por, setPor] = useState<number | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [dia, setDia] = useState(iso(new Date()))
  const [ref, setRef] = useState<Refeicao>('almoco')
  const editing = qs.get('editar') === '1'
  const r = recipes.items.find((x) => x.id === id)

  if (!r) return <div className="page"><Link to="/comida/receitas" className="row muted">{Icon.back()} Receitas</Link><div className="empty">{recipes.loaded ? 'Receita não encontrada.' : 'Carregando…'}</div></div>

  const set = (patch: Partial<Recipe>) => recipes.patch(r.id, patch)
  const setIng = (i: number, patch: Partial<Ingrediente>) => set({ ingredientes: r.ingredientes.map((x, k) => (k === i ? { ...x, ...patch } : x)) })
  const pessoas = parseInt(p.pessoas, 10) || 1
  const porcoes = por ?? Math.max(1, pessoas * r.rende)
  const k = porcoes / (r.rende || 1)
  const why = bloqueios(r, p)

  function addToPlan() {
    const existing = plan.items.find((m) => m.data === dia && m.refeicao === ref)
    if (existing) plan.patch(existing.id, { recipe_id: r!.id, texto: null })
    else plan.add({ id: newId(), data: dia, refeicao: ref, recipe_id: r!.id, texto: null })
    setAddOpen(false)
    toast.show('Adicionada ao cardápio', <Link to="/comida">Ver</Link>)
  }

  function apagar() {
    recipes.del(r!.id)
    plan.items.filter((m) => m.recipe_id === r!.id).forEach((m) => plan.patch(m.id, { recipe_id: null, texto: r!.nome }))
    nav('/comida/receitas')
  }

  if (editing) {
    return (
      <div className="page">
        <div className="between">
          <Link to="/comida/receitas" className="row muted" style={{ fontSize: 13, fontWeight: 700, gap: 6 }}>{Icon.back()} Receitas</Link>
          <button className="btn sm" onClick={() => setQs({})}>Pronto</button>
        </div>
        <div className="muted" style={{ fontSize: 12.5 }}>Editando · tudo salva sozinho</div>
        <label className="field">Nome<input className="input" value={r.nome} onChange={(e) => set({ nome: e.target.value })} /></label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label className="field">Tempo (min)<input className="input" inputMode="numeric" value={r.tempo || ''} onChange={(e) => set({ tempo: Number(e.target.value.replace(/\D/g, '')) || 0 })} /></label>
          <label className="field">Rende (porções)<input className="input" inputMode="numeric" value={r.rende || ''} onChange={(e) => set({ rende: Number(e.target.value.replace(/\D/g, '')) || 0 })} /></label>
        </div>
        <div className="field">Feita no<Chips options={EQUIPS} value={r.equip} onChange={(v) => set({ equip: v })} /></div>
        <div className="field">Tem carne?<Chips options={['Não', 'Sim']} value={r.carne ? 'Sim' : 'Não'} onChange={(v) => set({ carne: v === 'Sim' })} /></div>
        <div className="field">Contém<MultiChips options={ALERG} value={r.alergenos} onChange={(v) => set({ alergenos: v })} /></div>

        <div className="lb">Ingredientes</div>
        <div className="card" style={{ padding: '4px 12px' }}>
          <div className="list">
            {r.ingredientes.map((x, i) => (
              <div key={i} className="row" style={{ minHeight: 50, gap: 6 }}>
                <input className="inline-input" style={{ width: 52, flex: 'none', fontWeight: 800 }} inputMode="decimal" placeholder="qtd" aria-label="Quantidade" value={x.q ?? ''} onChange={(e) => { const v = e.target.value.replace(',', '.'); setIng(i, { q: v === '' ? null : Number(v) || 0 }) }} />
                <input className="inline-input" style={{ width: 64, flex: 'none' }} placeholder="unid." aria-label="Unidade" value={x.u} onChange={(e) => setIng(i, { u: e.target.value })} />
                <input className="inline-input" placeholder="ingrediente" aria-label="Ingrediente" value={x.n} onChange={(e) => setIng(i, { n: e.target.value })} />
                <button className="icon-btn" style={{ width: 34, height: 34, border: 0 }} aria-label="Remover ingrediente" onClick={() => set({ ingredientes: r.ingredientes.filter((_, k2) => k2 !== i) })}>{Icon.trash()}</button>
              </div>
            ))}
          </div>
          <button className="btn dashed sm" style={{ width: '100%', margin: '8px 0' }} onClick={() => set({ ingredientes: [...r.ingredientes, { q: null, u: '', n: '' }] })}>{Icon.plus()} Ingrediente</button>
        </div>

        <div className="lb">Modo de preparo</div>
        {r.passos.map((s, i) => (
          <div key={i} className="row" style={{ alignItems: 'flex-start' }}>
            <span style={{ width: 28, height: 28, borderRadius: 14, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, flex: 'none', marginTop: 9 }}>{i + 1}</span>
            <textarea className="input" style={{ minHeight: 60 }} value={s} aria-label={`Passo ${i + 1}`} onChange={(e) => set({ passos: r.passos.map((x, k2) => (k2 === i ? e.target.value : x)) })} />
            <button className="icon-btn" style={{ width: 34, height: 34, border: 0, marginTop: 6 }} aria-label="Remover passo" onClick={() => set({ passos: r.passos.filter((_, k2) => k2 !== i) })}>{Icon.trash()}</button>
          </div>
        ))}
        <button className="btn dashed sm" onClick={() => set({ passos: [...r.passos, ''] })}>{Icon.plus()} Passo</button>

        <div className="lb">Por porção (opcional)</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 6 }}>
          {(['kcal', 'p', 'c', 'g'] as const).map((key) => (
            <label key={key} className="field">{{ kcal: 'kcal', p: 'proteína', c: 'carbo', g: 'gordura' }[key]}
              <input className="input" inputMode="numeric" value={r.macros?.[key] ?? ''} onChange={(e) => {
                const v = Number(e.target.value.replace(/\D/g, ''))
                const base = r.macros ?? { kcal: 0, p: 0, c: 0, g: 0 }
                set({ macros: { ...base, [key]: v } })
              }} />
            </label>
          ))}
        </div>
        <button className="btn danger" onClick={apagar}>{Icon.trash()} Apagar receita</button>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="between">
        <Link to="/comida/receitas" className="row muted" style={{ fontSize: 13, fontWeight: 700, gap: 6 }}>{Icon.back()} Receitas</Link>
        <button className="btn ghost sm" onClick={() => setQs({ editar: '1' })}>Editar</button>
      </div>
      <div style={{ borderRadius: 24, padding: 18, minHeight: 150, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 8, background: tintFor(r.id) }}>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.1 }}>{r.nome}</div>
        <div className="chips">{[`${r.tempo} min`, r.equip, `rende ${r.rende}`].map((b) => <span key={b} style={{ fontSize: 11.5, fontWeight: 700, padding: '5px 10px', borderRadius: 10, background: 'rgba(255,255,255,.75)' }}>{b}</span>)}</div>
      </div>
      {why.length > 0 && <div style={{ background: 'var(--bad-bg)', color: 'var(--bad)', borderRadius: 14, padding: '12px 14px', fontSize: 12.5, fontWeight: 600 }}>Atenção: tem {why.join(', ')}, que está no seu perfil.</div>}

      <div className="card pad between">
        <span><b style={{ fontSize: 14 }}>Porções</b><br /><span className="muted" style={{ fontSize: 11.5 }}>as quantidades se ajustam</span></span>
        <span className="row">
          <button className="icon-btn" aria-label="Menos uma porção" onClick={() => setPor(Math.max(1, porcoes - 1))} style={{ fontSize: 20, fontWeight: 700 }}>−</button>
          <b style={{ minWidth: 28, textAlign: 'center', fontSize: 20 }}>{porcoes}</b>
          <button className="icon-btn acc" aria-label="Mais uma porção" onClick={() => setPor(Math.min(40, porcoes + 1))} style={{ fontSize: 20, fontWeight: 700 }}>+</button>
        </span>
      </div>

      <div className="lb">Ingredientes</div>
      <div className="card" style={{ padding: '4px 16px' }}>
        <div className="list">
          {r.ingredientes.filter((x) => x.n).map((x, i) => (
            <div key={i} className="row" style={{ minHeight: 44, fontSize: 14 }}>
              <b style={{ minWidth: 80 }}>{fmtQ(x.q == null ? null : x.q * k)} {x.u}</b><span>{x.n}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="lb">Modo de preparo</div>
      {r.passos.filter(Boolean).map((s, i) => (
        <div key={i} className="row" style={{ alignItems: 'flex-start', gap: 12 }}>
          <span style={{ width: 28, height: 28, borderRadius: 14, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, flex: 'none' }}>{i + 1}</span>
          <span style={{ fontSize: 14, lineHeight: 1.5, paddingTop: 3 }}>{s}</span>
        </div>
      ))}

      {p.macros && r.macros && (
        <>
          <div className="lb">Por porção</div>
          <div className="card pad" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', textAlign: 'center' }}>
            {[[r.macros.kcal, 'kcal'], [`${r.macros.p}g`, 'proteína'], [`${r.macros.c}g`, 'carbo'], [`${r.macros.g}g`, 'gordura']].map(([v, l]) => <div key={l}><b style={{ fontSize: 16 }}>{v}</b><div className="muted" style={{ fontSize: 10.5 }}>{l}</div></div>)}
          </div>
        </>
      )}
      {!p.macros && <Link to="/comida/perfil" className="muted" style={{ fontSize: 12.5 }}>Quer ver calorias e macros? <b style={{ color: 'var(--acc)' }}>Ative no seu perfil</b></Link>}

      <button className="btn" onClick={() => setAddOpen(true)}>Adicionar ao cardápio</button>

      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title="Adicionar ao cardápio">
        <div className="field">Dia
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 4 }}>
            {weekDays(new Date()).map((d) => (
              <button key={iso(d)} type="button" className="chip" aria-pressed={iso(d) === dia} onClick={() => setDia(iso(d))} style={{ flexDirection: 'column', padding: '6px 0', minHeight: 52, justifyContent: 'center', gap: 0 }}>
                <span style={{ fontSize: 10 }}>{DIAS_CURTOS[d.getDay()]}</span><b>{d.getDate()}</b>
              </button>
            ))}
          </div>
        </div>
        <div className="field">Refeição<div className="chips">{REF.map(([k2, l]) => <button key={k2} type="button" className="chip" aria-pressed={ref === k2} onClick={() => setRef(k2)}>{l}</button>)}</div></div>
        <button className="btn" onClick={addToPlan}>Adicionar</button>
      </Sheet>
      {toast.node}
    </div>
  )
}
