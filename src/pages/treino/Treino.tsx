import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, Sheet, useToast } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { fmtHora, fromIso, todayIso, DIAS_CURTOS, parseHora } from '../../lib/dates'
import { Link as RLink } from 'react-router-dom'
import type { EventItem, Exercicio, SetLog, WorkoutSession, WorkoutTemplate } from '../../lib/types'
import { TreinoHeader, blankExercicio, divisaoSugerida } from './shared'

const vazio = (): SetLog => ({ kg: null, reps: null, feito: false })
const num = (v: string) => { const n = Number(v.replace(',', '.')); return v.trim() === '' || Number.isNaN(n) ? null : n }

export default function Treino() {
  const tpls = useCollection<WorkoutTemplate>('workout_templates')
  const sessions = useCollection<WorkoutSession>('workout_sessions')
  const events = useCollection<EventItem>('events')
  const toast = useToast()
  const hoje = todayIso()
  const ordered = [...tpls.items].sort((a, b) => a.ordem - b.ordem)
  const sessHoje = sessions.items.find((s) => s.data === hoje)
  const [selId, setSelId] = useState<string | null>(null)
  const [editId, setEditId] = useState<string | null>(null)
  const [ag, setAg] = useState<{ data: string; hora: string; dur: number } | null>(null)

  // sugere o próximo treino da sequência (depois do último feito)
  const sugerido = useMemo(() => {
    if (sessHoje) return sessHoje.template_id
    const ultimas = [...sessions.items].filter((s) => s.data < hoje).sort((a, b) => (a.data < b.data ? 1 : -1))
    const last = ultimas[0]
    if (!last || !ordered.length) return ordered[0]?.id ?? null
    const i = ordered.findIndex((t) => t.id === last.template_id)
    return ordered[(i + 1) % ordered.length]?.id ?? ordered[0].id
  }, [sessions.items, ordered, sessHoje, hoje])

  const sel = ordered.find((t) => t.id === (selId ?? sugerido)) ?? ordered[0]
  const sess = sessions.items.find((s) => s.data === hoje && s.template_id === sel?.id)
  const agendaHoje = events.items.filter((e) => e.data === hoje && e.categoria === 'treino').sort((a, b) => a.inicio - b.inicio)

  function ultima(nome: string) {
    const hist = sessions.items.filter((s) => s.data < hoje && s.sets[nome]?.some((x) => x.kg != null || x.reps != null)).sort((a, b) => (a.data < b.data ? 1 : -1))
    const s = hist[0]
    if (!s) return null
    const best = s.sets[nome].filter((x) => x.kg != null || x.reps != null).sort((a, b) => (b.kg ?? 0) - (a.kg ?? 0))[0]
    const d = fromIso(s.data)
    return { txt: `${best.kg ?? '–'} kg × ${best.reps ?? '–'}`, quando: `${DIAS_CURTOS[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}`, kg: best.kg, reps: best.reps }
  }

  function setsDe(ex: Exercicio): SetLog[] {
    const cur = sess?.sets[ex.nome] ?? []
    return Array.from({ length: Math.max(1, ex.series) }, (_, i) => cur[i] ?? vazio())
  }

  function writeSet(ex: Exercicio, i: number, patch: Partial<SetLog>) {
    if (!sel) return
    const list = setsDe(ex).map((x, k) => (k === i ? { ...x, ...patch } : x))
    if (sess) sessions.patch(sess.id, { sets: { ...sess.sets, [ex.nome]: list } })
    else sessions.add({ id: newId(), data: hoje, template_id: sel.id, sets: { [ex.nome]: list }, concluido: false })
  }

  const total = sel ? sel.exercicios.reduce((a, e) => a + Math.max(1, e.series), 0) : 0
  const feitas = sel ? sel.exercicios.reduce((a, e) => a + setsDe(e).filter((x) => x.feito).length, 0) : 0

  function concluir() {
    if (!sel) return
    if (sess) sessions.patch(sess.id, { concluido: true })
    else sessions.add({ id: newId(), data: hoje, template_id: sel.id, sets: {}, concluido: true })
    toast.show(`Treino ${sel.nome} concluído. Mandou bem!`)
  }

  function agendar() {
    if (!ag || !sel) return
    const titulo = `Treino ${sel.nome}${sel.foco ? ` · ${sel.foco}` : ''}`
    events.add({ id: newId(), data: ag.data, inicio: parseHora(ag.hora) ?? 7, duracao: ag.dur, titulo, categoria: 'treino', tipo_treino: 'Musculação', cor: null, nota: null })
    const d = fromIso(ag.data)
    setAg(null)
    toast.show(`${titulo} na agenda · ${DIAS_CURTOS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} às ${ag.hora}`, <RLink to="/agenda">Ver</RLink>)
  }

  // ---------- edição da divisão ----------
  const ed = tpls.items.find((t) => t.id === editId)
  const setEd = (p: Partial<WorkoutTemplate>) => ed && tpls.patch(ed.id, p)
  const setEx = (i: number, p: Partial<Exercicio>) => ed && setEd({ exercicios: ed.exercicios.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  function novoTreino() {
    const letra = String.fromCharCode(65 + ordered.length)
    const t: WorkoutTemplate = { id: newId(), nome: letra, foco: '', ordem: ordered.length, aquecimento: '', exercicios: [blankExercicio()] }
    tpls.add(t)
    setSelId(t.id)
    setEditId(t.id)
  }

  if (tpls.loaded && !ordered.length) {
    return (
      <div className="page">
        <TreinoHeader sub="sua divisão de treino" />
        <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14, lineHeight: 1.5 }}>
          <b style={{ fontSize: 16 }}>Monte sua divisão</b>
          Comece com uma divisão A/B/C/D sugerida e ajuste do seu jeito, ou crie do zero.
          <button className="btn" onClick={() => tpls.addMany(divisaoSugerida())}>Usar divisão sugerida</button>
          <button className="btn ghost" onClick={novoTreino}>Criar do zero</button>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <TreinoHeader sub={sel ? `hoje · treino ${sel.nome}` : 'carregando…'} right={sel && <button className="btn ghost sm" onClick={() => setEditId(sel.id)}>Editar treino</button>} />

      {agendaHoje.length > 0 && (
        <Link to="/agenda" className="card pad row" style={{ fontSize: 13 }}>
          {Icon.agenda()}
          <span>Na agenda hoje: {agendaHoje.map((e) => `${e.tipo_treino ?? e.titulo} às ${fmtHora(e.inicio)}`).join(' · ')}</span>
        </Link>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${ordered.length + 1}, minmax(0,1fr))`, gap: 6 }}>
        {ordered.map((t) => {
          const on = t.id === sel?.id
          return (
            <button key={t.id} type="button" aria-pressed={on} onClick={() => setSelId(t.id)}
              style={{ minHeight: 60, borderRadius: 14, border: `1.5px solid ${on ? 'var(--acc)' : 'var(--line)'}`, background: on ? 'var(--acc)' : '#fff', color: on ? '#fff' : 'var(--ink)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 4, gap: 2 }}>
              <b style={{ fontSize: 17 }}>{t.nome}</b>
              <span style={{ fontSize: 9.5, lineHeight: 1.2, textAlign: 'center' }}>{t.foco}</span>
            </button>
          )
        })}
        <button type="button" aria-label="Novo treino" onClick={novoTreino} style={{ minHeight: 60, borderRadius: 14, border: '1.5px dashed var(--line)', background: 'transparent', color: 'var(--acc)' }}>{Icon.plus()}</button>
      </div>

      {sel && (
        <div className="split">
          <div>
            <div className="between">
              <h2 className="h2" style={{ fontSize: 22 }}>Treino {sel.nome}{sel.foco ? ` · ${sel.foco}` : ''}</h2>
              <span className="muted" style={{ fontSize: 12 }}>{feitas} de {total} séries</span>
            </div>
            <div style={{ height: 8, borderRadius: 4, background: 'var(--soft)', overflow: 'hidden' }}><div style={{ height: 8, width: `${total ? (feitas / total) * 100 : 0}%`, background: 'var(--acc)', transition: 'width .2s' }} /></div>
            {sel.aquecimento && <div style={{ background: 'var(--c2)', borderRadius: 16, padding: '12px 14px', fontSize: 12.5, lineHeight: 1.45 }}><b>Aquecimento:</b> {sel.aquecimento}</div>}

            {sel.exercicios.map((ex, ei) => {
              const u = ultima(ex.nome)
              return (
                <div key={ei} className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="between" style={{ alignItems: 'baseline' }}><b style={{ fontSize: 15 }}>{ex.nome || 'Exercício sem nome'}</b><span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{ex.series} × {ex.reps}</span></div>
                  {(ex.descanso || ex.nota) && <div className="muted" style={{ fontSize: 12 }}>{[ex.descanso && `Descanso ${ex.descanso}`, ex.nota].filter(Boolean).join('. ')}</div>}
                  <div className="row" style={{ gap: 6 }}>
                    {u ? <><span style={{ background: 'var(--ink)', color: '#fff', fontSize: 11, fontWeight: 600, padding: '4px 9px', borderRadius: 9 }}>Última: {u.txt}</span><span className="muted" style={{ fontSize: 11 }}>{u.quando}</span></> : <span className="muted" style={{ fontSize: 11 }}>Primeira vez: anote a carga que usar</span>}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '40px minmax(0,1fr) minmax(0,1fr) 44px', gap: 6, fontSize: 10.5, color: 'var(--mut)' }}><span>Série</span><span>Carga (kg)</span><span>Reps</span><span /></div>
                  {setsDe(ex).map((st, si) => (
                    <div key={si} style={{ display: 'grid', gridTemplateColumns: '40px minmax(0,1fr) minmax(0,1fr) 44px', gap: 6, alignItems: 'center' }}>
                      <span className="muted" style={{ textAlign: 'center', fontWeight: 700 }}>{si + 1}</span>
                      <input className="input" style={{ textAlign: 'center', fontWeight: 700, background: 'var(--c2)', border: 0, minHeight: 40 }} inputMode="decimal" aria-label={`Carga da série ${si + 1} de ${ex.nome}`} placeholder={u?.kg != null ? String(u.kg) : '–'} value={st.kg ?? ''} onChange={(e) => writeSet(ex, si, { kg: num(e.target.value) })} />
                      <input className="input" style={{ textAlign: 'center', fontWeight: 700, background: 'var(--c2)', border: 0, minHeight: 40 }} inputMode="numeric" aria-label={`Reps da série ${si + 1} de ${ex.nome}`} placeholder={u?.reps != null ? String(u.reps) : '–'} value={st.reps ?? ''} onChange={(e) => writeSet(ex, si, { reps: num(e.target.value) })} />
                      <button type="button" role="checkbox" aria-checked={st.feito} aria-label={`Concluir série ${si + 1}`} onClick={() => writeSet(ex, si, { feito: !st.feito, kg: st.kg ?? u?.kg ?? null, reps: st.reps ?? u?.reps ?? null })}
                        style={{ width: 44, height: 40, borderRadius: 10, border: `1.5px solid ${st.feito ? 'var(--acc)' : 'var(--line)'}`, background: st.feito ? 'var(--acc)' : '#fff', color: st.feito ? '#fff' : 'var(--mut)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{Icon.check()}</button>
                    </div>
                  ))}
                </div>
              )
            })}
            <button className="btn ghost" onClick={() => setAg({ data: hoje, hora: '07:00', dur: 1 })}>{Icon.agenda()} Agendar treino {sel.nome}</button>
            <button className="btn" onClick={concluir} disabled={!!sess?.concluido}>{sess?.concluido ? 'Treino concluído hoje ✓' : 'Concluir treino'}</button>
          </div>
          <div>
            <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, lineHeight: 1.45 }}>
              <b style={{ fontSize: 16 }}>Regras do jogo</b>
              <span><b>Progressão:</b> fez o topo das reps em todas as séries? Sobe a carga no próximo treino.</span>
              <span><b>Intensidade:</b> termine cada série com 1–2 reps na reserva.</span>
              <span><b>Dia fraco:</b> mantém a carga e foca na execução. Tá tudo certo.</span>
              <span className="muted" style={{ fontSize: 12 }}>Dica: tocar no ✓ sem preencher repete a carga da última vez.</span>
            </div>
          </div>
        </div>
      )}

      <Sheet open={!!ag} onClose={() => setAg(null)} title={sel ? `Agendar treino ${sel.nome}` : ''}>
        {ag && (
          <>
            <div className="cols2">
              <label className="field">Dia<input className="input" type="date" value={ag.data} onChange={(e) => e.target.value && setAg({ ...ag, data: e.target.value })} /></label>
              <label className="field">Horário<input className="input" type="time" value={ag.hora} onChange={(e) => setAg({ ...ag, hora: e.target.value })} /></label>
            </div>
            <div className="field">Duração<div className="chips">{[[0.75, '45 min'], [1, '1h'], [1.5, '1h30']].map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={ag.dur === v} onClick={() => setAg({ ...ag, dur: v as number })}>{l}</button>)}</div></div>
            <button className="btn" onClick={agendar}>Colocar na agenda</button>
          </>
        )}
      </Sheet>

      <Sheet open={!!ed} onClose={() => setEditId(null)} title={ed ? `Editar treino ${ed.nome}` : ''}>
        {ed && (
          <>
            <div className="muted" style={{ fontSize: 12 }}>Tudo salva sozinho.</div>
            <div style={{ display: 'grid', gridTemplateColumns: '90px 1fr', gap: 8 }}>
              <label className="field">Nome<input className="input" value={ed.nome} onChange={(e) => setEd({ nome: e.target.value })} /></label>
              <label className="field">Foco<input className="input" value={ed.foco} placeholder="Ex.: Costas + bíceps" onChange={(e) => setEd({ foco: e.target.value })} /></label>
            </div>
            <label className="field">Aquecimento<textarea className="input" value={ed.aquecimento} onChange={(e) => setEd({ aquecimento: e.target.value })} /></label>
            <div className="lb">Exercícios</div>
            {ed.exercicios.map((x, i) => (
              <div key={i} className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="row">
                  <input className="input" value={x.nome} placeholder="Nome do exercício" aria-label="Nome do exercício" onChange={(e) => setEx(i, { nome: e.target.value })} />
                  <button className="icon-btn" aria-label="Remover exercício" onClick={() => setEd({ exercicios: ed.exercicios.filter((_, k) => k !== i) })}>{Icon.trash()}</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '70px 1fr 1fr', gap: 6 }}>
                  <label className="field">Séries<input className="input" inputMode="numeric" value={x.series || ''} onChange={(e) => setEx(i, { series: Math.min(10, Number(e.target.value.replace(/\D/g, '')) || 0) })} /></label>
                  <label className="field">Reps<input className="input" value={x.reps} onChange={(e) => setEx(i, { reps: e.target.value })} /></label>
                  <label className="field">Descanso<input className="input" value={x.descanso} onChange={(e) => setEx(i, { descanso: e.target.value })} /></label>
                </div>
                <input className="input" value={x.nota} placeholder="Dica de execução (opcional)" aria-label="Dica" onChange={(e) => setEx(i, { nota: e.target.value })} />
              </div>
            ))}
            <button className="btn dashed sm" onClick={() => setEd({ exercicios: [...ed.exercicios, blankExercicio()] })}>{Icon.plus()} Exercício</button>
            <button className="btn danger" onClick={() => { tpls.del(ed.id); setEditId(null); setSelId(null) }}>{Icon.trash()} Apagar treino {ed.nome}</button>
          </>
        )}
      </Sheet>
      {toast.node}
    </div>
  )
}

