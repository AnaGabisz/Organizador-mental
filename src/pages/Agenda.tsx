import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { refeicoesDoDia } from '../lib/feed'
import { usePerfil } from './comida/shared'
import { Chips, Icon, Sheet, useToast } from '../components/ui'
import { useCollection } from '../lib/store'
import { newId } from '../lib/db'
import { DIAS_CURTOS, DIAS_LONGOS, MESES, addDays, fmtHora, fromIso, iso, parseHora, toTimeInput, todayIso, weekDays } from '../lib/dates'
import { CATALOGO, textOn } from '../lib/themes'
import type { Categoria, EventItem, MealPlanItem, Recipe } from '../lib/types'

const START = 6
const END = 23
const HOUR = 48

export const CATS: { id: Categoria; nome: string; bg: string; dot: string }[] = [
  { id: 'trabalho', nome: 'Trabalho', bg: 'var(--c1)', dot: 'var(--d1)' },
  { id: 'treino', nome: 'Treino', bg: 'var(--c2)', dot: 'var(--d2)' },
  { id: 'faculdade', nome: 'Faculdade', bg: 'var(--c3)', dot: 'var(--d3)' },
  { id: 'pessoal', nome: 'Pessoal', bg: 'var(--c4)', dot: 'var(--d4)' }
]
const TIPOS = ['Musculação', 'Pilates', 'Yoga', 'Corrida', 'Bike', 'Luta', 'Natação', 'Outro'] as const
const DURS: [number, string][] = [[0.5, '30 min'], [1, '1h'], [1.5, '1h30'], [2, '2h'], [3, '3h']]

type Draft = { id: string | null; titulo: string; data: string; hora: string; duracao: number; categoria: Categoria; tipo: string; cor: string | null; nota: string }

function blank(data: string): Draft {
  const h = Math.min(22, Math.max(START, new Date().getHours() + 1))
  return { id: null, titulo: '', data, hora: toTimeInput(h), duracao: 1, categoria: 'pessoal', tipo: 'Musculação', cor: null, nota: '' }
}

/** Distribui compromissos que se sobrepõem em colunas lado a lado. */
function layout(evs: EventItem[]) {
  const sorted = [...evs].sort((a, b) => a.inicio - b.inicio || b.duracao - a.duracao)
  const cols: number[] = []
  const res = sorted.map((e) => {
    let c = cols.findIndex((end) => end <= e.inicio + 1e-6)
    if (c === -1) { c = cols.length; cols.push(0) }
    cols[c] = e.inicio + e.duracao
    return { e, col: c }
  })
  return res.map((r) => {
    const overl = res.filter((o) => o.e.inicio < r.e.inicio + r.e.duracao && r.e.inicio < o.e.inicio + o.e.duracao)
    const n = Math.max(...overl.map((o) => o.col)) + 1
    return { ...r, n }
  })
}

export default function Agenda() {
  const events = useCollection<EventItem>('events')
  const plan = useCollection<MealPlanItem>('meal_plan')
  const recipes = useCollection<Recipe>('recipes')
  const perfil = usePerfil()
  const navigate = useNavigate()
  const [sel, setSel] = useState(todayIso())
  const [draft, setDraft] = useState<Draft | null>(null)
  const toast = useToast()
  const scroller = useRef<HTMLDivElement>(null)
  const selDate = fromIso(sel)
  const days = weekDays(selDate)
  const hoje = todayIso()

  const doDia = useMemo(() => [...events.items.filter((e) => e.data === sel), ...refeicoesDoDia(plan.items, recipes.items, perfil, sel)], [events.items, plan.items, recipes.items, perfil, sel])
  const placed = layout(doDia)
  const now = new Date()
  const nowH = now.getHours() + now.getMinutes() / 60

  useEffect(() => {
    // rola a linha do tempo pra perto do horário atual (ou 7h)
    const h = sel === hoje ? Math.max(START, nowH - 1.5) : 7
    window.scrollTo({ top: 0 })
    scroller.current?.scrollTo({ top: (h - START) * HOUR })
  }, [sel]) // eslint-disable-line

  function open(e?: EventItem) {
    if (!e) { setDraft(blank(sel)); return }
    if (e.link) { navigate(e.link); return }
    setDraft({ id: e.id, titulo: e.titulo, data: e.data, hora: toTimeInput(e.inicio), duracao: e.duracao, categoria: e.categoria, tipo: e.tipo_treino ?? 'Musculação', cor: e.cor, nota: e.nota ?? '' })
  }

  function save() {
    if (!draft) return
    const inicio = parseHora(draft.hora) ?? 9
    const titulo = draft.titulo.trim() || (draft.categoria === 'treino' ? `Treino · ${draft.tipo}` : 'Compromisso')
    const row: Omit<EventItem, 'id'> = {
      titulo, data: draft.data, inicio, duracao: draft.duracao, categoria: draft.categoria,
      tipo_treino: draft.categoria === 'treino' ? draft.tipo : null, cor: draft.cor, nota: draft.nota.trim() || null
    }
    if (draft.id) events.patch(draft.id, row)
    else events.add({ id: newId(), ...row })
    setDraft(null)
    if (draft.data !== sel) setSel(draft.data)
    toast.show(draft.id ? 'Compromisso atualizado' : draft.categoria === 'treino' ? `${titulo} salvo como treino de ${draft.tipo.toLowerCase()}` : `${titulo} salvo`)
  }

  function removeDraft() {
    if (!draft?.id) return
    const old = events.items.find((e) => e.id === draft.id)
    events.del(draft.id)
    setDraft(null)
    if (old) toast.show('Compromisso apagado', <button onClick={() => events.add(old)}>Desfazer</button>)
  }

  const set = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d))
  const hours = Array.from({ length: END - START + 1 }, (_, i) => START + i)

  return (
    <div className="page">
      <div className="between" style={{ alignItems: 'flex-end' }}>
        <div>
          <div className="sub">{MESES[days[0].getMonth()]}{days[0].getMonth() !== days[6].getMonth() ? ` · ${MESES[days[6].getMonth()]}` : ''} {days[6].getFullYear()}</div>
          <h1 className="h1">{sel === hoje ? 'Hoje' : DIAS_LONGOS[selDate.getDay()]}, {selDate.getDate()}</h1>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" aria-label="Semana anterior" onClick={() => setSel(iso(addDays(selDate, -7)))}>{Icon.prev()}</button>
          {sel !== hoje && <button className="btn ghost sm" onClick={() => setSel(hoje)}>Hoje</button>}
          <button className="icon-btn" aria-label="Próxima semana" onClick={() => setSel(iso(addDays(selDate, 7)))}>{Icon.next()}</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 4 }}>
        {days.map((d) => {
          const k = iso(d)
          const on = k === sel
          const has = events.items.some((e) => e.data === k) || (perfil.refeicoesNaAgenda && plan.items.some((m) => m.data === k))
          return (
            <button key={k} type="button" aria-pressed={on} aria-label={`${DIAS_LONGOS[d.getDay()]}, ${d.getDate()}`} onClick={() => setSel(k)}
              style={{ background: 'none', border: 0, padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--mut)', fontWeight: k === hoje ? 800 : 500 }}>
              {DIAS_CURTOS[d.getDay()]}
              <span style={{ width: 38, height: 38, borderRadius: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, background: on ? 'var(--acc)' : 'transparent', color: on ? '#fff' : 'var(--ink)', border: k === hoje && !on ? '1.5px solid var(--acc)' : 0 }}>{d.getDate()}</span>
              <span className="dot" style={{ width: 5, height: 5, background: has ? 'var(--d3)' : 'transparent' }} />
            </button>
          )
        })}
      </div>

      <div className="chips" style={{ gap: 14, fontSize: 11.5, color: 'var(--mut)', fontWeight: 500 }}>
        {CATS.map((c) => <span key={c.id} className="row" style={{ gap: 6 }}><span className="dot" style={{ background: c.dot }} />{c.nome}</span>)}
      </div>

      <div ref={scroller} className="card" style={{ padding: '12px 10px 12px 0', maxHeight: '62dvh', overflowY: 'auto' }}>
        <div style={{ position: 'relative', height: (END - START) * HOUR + 8 }}>
          {hours.map((h) => (
            <div key={h} style={{ position: 'absolute', left: 0, right: 0, top: (h - START) * HOUR, borderTop: '1px solid var(--line)' }}>
              <span style={{ position: 'absolute', left: 0, width: 42, top: -7, textAlign: 'right', fontSize: 10, color: 'var(--mut)', background: '#fff' }}>{h}h</span>
            </div>
          ))}
          {/* tocar num horário vazio cria compromisso naquele horário */}
          <button type="button" aria-label="Criar compromisso neste dia" onClick={(ev) => {
            const r = (ev.currentTarget as HTMLElement).getBoundingClientRect()
            const h = Math.min(END - 1, Math.max(START, START + Math.floor(((ev.clientY - r.top) / HOUR) * 2) / 2))
            setDraft({ ...blank(sel), hora: toTimeInput(h) })
          }} style={{ position: 'absolute', left: 50, right: 0, top: 0, bottom: 0, background: 'transparent', border: 0 }} />
          {placed.map(({ e, col, n }) => {
            const cat = CATS.find((c) => c.id === e.categoria) ?? CATS[3]
            const bg = e.cor ?? cat.bg
            const color = e.cor ? textOn(e.cor) : 'var(--ink)'
            const h = Math.max(22, e.duracao * HOUR - 3)
            const short = e.duracao < 1
            return (
              <button key={e.id} type="button" onClick={() => open(e)}
                style={{ position: 'absolute', top: (e.inicio - START) * HOUR + 1, height: h, left: `calc(54px + (100% - 58px) * ${col / n})`, width: `calc((100% - 58px) / ${n} - 4px)`, background: e.link ? 'var(--bg)' : bg, color, border: e.link ? '1.5px dashed var(--line)' : 0, borderRadius: 10, padding: short ? '0 10px' : '5px 10px', textAlign: 'left', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: short ? 'center' : 'flex-start' }}>
                <span className="row" style={{ gap: 6, fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap' }}>
                  <span className="dot" style={{ width: 7, height: 7, background: e.cor ? 'currentColor' : cat.dot }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.titulo}</span>
                  <span style={{ fontWeight: 500, fontSize: 11, opacity: 0.75 }}>{fmtHora(e.inicio)}</span>
                </span>
                {!short && (e.tipo_treino || e.nota) && <span style={{ fontSize: 11, opacity: 0.75, paddingLeft: 13 }}>{e.tipo_treino ?? e.nota}</span>}
              </button>
            )
          })}
          {sel === hoje && nowH >= START && nowH <= END && (
            <div style={{ position: 'absolute', left: 48, right: 0, top: (nowH - START) * HOUR, borderTop: '2px solid var(--acc)', pointerEvents: 'none' }}>
              <span style={{ position: 'absolute', left: -5, top: -6, width: 10, height: 10, borderRadius: 5, background: 'var(--acc)' }} />
            </div>
          )}
        </div>
      </div>
      {doDia.length === 0 && <div className="empty" style={{ padding: 4 }}>Nada marcado. Toque num horário ou no botão abaixo.</div>}

      <button className="btn fab" onClick={() => open()}>{Icon.plus()} Compromisso</button>

      <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? 'Editar compromisso' : 'Novo compromisso'}>
        {draft && (
          <>
            <label className="field">O que é
              <input className="input" value={draft.titulo} onChange={(e) => set({ titulo: e.target.value })} placeholder="Ex.: Aula de Pilates" autoFocus={!draft.id} />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label className="field">Dia<input className="input" type="date" value={draft.data} onChange={(e) => e.target.value && set({ data: e.target.value })} /></label>
              <label className="field">Horário<input className="input" type="time" value={draft.hora} onChange={(e) => set({ hora: e.target.value })} /></label>
            </div>
            <div className="field">Duração
              <div className="chips">{DURS.map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={draft.duracao === v} onClick={() => set({ duracao: v })}>{l}</button>)}</div>
            </div>
            <div className="field">Categoria
              <div className="chips">
                {CATS.map((c) => (
                  <button key={c.id} type="button" className="chip" aria-pressed={draft.categoria === c.id} onClick={() => set({ categoria: c.id })}>
                    <span className="dot" style={{ background: draft.categoria === c.id ? '#fff' : c.dot }} />{c.nome}
                  </button>
                ))}
              </div>
            </div>
            {draft.categoria === 'treino' && (
              <div className="field">Tipo de treino
                <Chips options={TIPOS} value={draft.tipo as (typeof TIPOS)[number]} onChange={(v) => set({ tipo: v })} />
                <span style={{ fontWeight: 500 }}>Fica registrado como treino e vai aparecer no módulo de Treino.</span>
              </div>
            )}
            <div className="field">Cor <span style={{ fontWeight: 500 }}>(opcional · qualquer cor do catálogo)</span>
              <div className="swatch-row" style={{ margin: '0 -4px' }}>
                <button type="button" className="swatch" aria-pressed={!draft.cor} aria-label="Usar a cor da categoria" onClick={() => set({ cor: null })} style={{ background: '#fff', border: '2px dashed var(--line)' }} />
                {CATALOGO.map((c) => <button key={c} type="button" className="swatch" aria-pressed={draft.cor === c} aria-label={`Cor ${c}`} onClick={() => set({ cor: c })} style={{ background: c }} />)}
              </div>
            </div>
            <label className="field">Anotação<textarea className="input" value={draft.nota} onChange={(e) => set({ nota: e.target.value })} placeholder="Opcional" /></label>
            <button className="btn" onClick={save}>{draft.id ? 'Salvar alterações' : 'Salvar na agenda'}</button>
            {draft.id && <button className="btn danger" onClick={removeDraft}>{Icon.trash()} Apagar compromisso</button>}
          </>
        )}
      </Sheet>
      {toast.node}
    </div>
  )
}
