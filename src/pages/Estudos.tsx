import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Icon, Sheet, useToast } from '../components/ui'
import { useCollection } from '../lib/store'
import { newId } from '../lib/db'
import { DIAS_CURTOS, addDays, fmtHora, fromIso, iso, todayIso } from '../lib/dates'
import type { EventItem, Frente, WorkArea, WorkItem } from '../lib/types'

const TINT = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)']

function prazoChip(prazo: string | null, hoje: string) {
  if (!prazo) return { t: 'sem prazo', bg: 'var(--soft)', fg: 'var(--mut)' }
  const dias = Math.round((fromIso(prazo).getTime() - fromIso(hoje).getTime()) / 86400000)
  if (dias < 0) return { t: dias === -1 ? 'atrasado 1 dia' : `atrasado ${-dias} dias`, bg: 'var(--bad-bg)', fg: 'var(--bad)' }
  if (dias === 0) return { t: 'hoje', bg: 'var(--bad-bg)', fg: 'var(--bad)' }
  if (dias === 1) return { t: 'amanhã', bg: 'var(--warn-bg)', fg: 'var(--warn)' }
  if (dias <= 5) return { t: `em ${dias} dias`, bg: 'var(--warn-bg)', fg: 'var(--warn)' }
  return { t: `em ${dias} dias`, bg: 'var(--ok-bg)', fg: 'var(--ok)' }
}

type Draft = { id: string | null; titulo: string; prazo: string; area_id: string | null; prioridade: boolean; nota: string }

export default function Estudos() {
  const [qs, setQs] = useSearchParams()
  const frente: Frente = qs.get('frente') === 'trabalho' ? 'trabalho' : 'faculdade'
  const areas = useCollection<WorkArea>('work_areas')
  const items = useCollection<WorkItem>('work_items')
  const events = useCollection<EventItem>('events')
  const toast = useToast()
  const hoje = todayIso()
  const [filtro, setFiltro] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [novaArea, setNovaArea] = useState('')
  const [verFeitos, setVerFeitos] = useState(false)

  const minhasAreas = areas.items.filter((a) => a.tipo === frente)
  const doTipo = items.items.filter((i) => i.tipo === frente && (!filtro || i.area_id === filtro))
  const abertos = doTipo.filter((i) => !i.feito).sort((a, b) => (a.prazo ?? '9999') < (b.prazo ?? '9999') ? -1 : 1)
  const feitos = doTipo.filter((i) => i.feito)
  const semana = Array.from({ length: 7 }, (_, i) => iso(addDays(new Date(), i)))
  const naAgenda = events.items.filter((e) => e.categoria === frente && semana.includes(e.data)).sort((a, b) => (a.data === b.data ? a.inicio - b.inicio : a.data < b.data ? -1 : 1))
  const L = frente === 'faculdade' ? { area: 'Matérias', nova: 'Nova matéria', item: 'Novo prazo', sub: 'entregas, provas e estudos' } : { area: 'Projetos', nova: 'Novo projeto', item: 'Nova tarefa', sub: 'tarefas e prazos do trabalho' }
  const areaNome = (id: string | null) => minhasAreas.find((a) => a.id === id)?.nome

  function salvar() {
    if (!draft) return
    const row = { titulo: draft.titulo.trim() || 'Sem título', prazo: draft.prazo || null, area_id: draft.area_id, prioridade: draft.prioridade, nota: draft.nota.trim() || null }
    if (draft.id) items.patch(draft.id, row)
    else items.add({ id: newId(), tipo: frente, feito: false, ...row })
    setDraft(null)
  }

  function bloquearTempo() {
    if (!draft) return
    const dia = draft.prazo && draft.prazo > hoje ? iso(addDays(fromIso(draft.prazo), -1)) : hoje
    const titulo = `${frente === 'faculdade' ? 'Estudar' : 'Focar'}: ${draft.titulo.trim() || 'tarefa'}`
    events.add({ id: newId(), data: dia, inicio: frente === 'faculdade' ? 19 : 14, duracao: 1, titulo, categoria: frente, tipo_treino: null, cor: null, nota: null })
    const d = fromIso(dia)
    toast.show(`Bloqueado na agenda: ${DIAS_CURTOS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`, <Link to="/agenda">Ver</Link>)
  }

  function addArea() {
    const n = novaArea.trim()
    if (!n) return
    areas.add({ id: newId(), tipo: frente, nome: n })
    setNovaArea('')
  }

  const row = (i: WorkItem) => {
    const c = prazoChip(i.prazo, hoje)
    return (
      <div key={i.id} className="row" style={{ minHeight: 60 }}>
        <Check on={i.feito} label={`Concluir ${i.titulo}`} onToggle={() => items.patch(i.id, { feito: !i.feito })} />
        <button type="button" onClick={() => setDraft({ id: i.id, titulo: i.titulo, prazo: i.prazo ?? '', area_id: i.area_id, prioridade: i.prioridade, nota: i.nota ?? '' })} style={{ flex: 1, minWidth: 0, background: 'none', border: 0, padding: 0, textAlign: 'left' }}>
          <b className={i.feito ? 'done-text' : ''} style={{ fontSize: 14 }}>{i.titulo}{i.prioridade && !i.feito ? ' ·  alta' : ''}</b>
          <div className="muted" style={{ fontSize: 11.5 }}>{[areaNome(i.area_id), i.nota].filter(Boolean).join(' · ') || ' '}</div>
        </button>
        {!i.feito && <span style={{ fontSize: 11.5, fontWeight: 700, padding: '5px 9px', borderRadius: 10, background: c.bg, color: c.fg, whiteSpace: 'nowrap' }}>{c.t}</span>}
      </div>
    )
  }

  return (
    <div className="page">
      <div>
        <div className="sub">{L.sub}</div>
        <h1 className="h1">Estudos e trabalho</h1>
      </div>
      <div className="seg" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <button className={frente === 'faculdade' ? 'on' : ''} onClick={() => { setQs({}); setFiltro(null) }}>Faculdade</button>
        <button className={frente === 'trabalho' ? 'on' : ''} onClick={() => { setQs({ frente: 'trabalho' }); setFiltro(null) }}>Trabalho</button>
      </div>

      <div className="split">
        <div>
          <div className="between">
            <h2 className="h2">{filtro ? areaNome(filtro) : frente === 'faculdade' ? 'Próximos prazos' : 'Tarefas'}</h2>
            {filtro && <button className="btn ghost sm" onClick={() => setFiltro(null)}>Ver tudo</button>}
          </div>
          <div className="card" style={{ padding: '4px 14px' }}>
            <div className="list">
              {abertos.map(row)}
              <button type="button" className="row" style={{ minHeight: 52, width: '100%', background: 'none', border: 0, padding: 0, color: 'var(--acc)', fontWeight: 700 }} onClick={() => setDraft({ id: null, titulo: '', prazo: '', area_id: filtro, prioridade: false, nota: '' })}>
                <span style={{ width: 24, display: 'flex', justifyContent: 'center' }}>{Icon.plus()}</span>{L.item}
              </button>
            </div>
          </div>
          {abertos.length === 0 && <div className="empty" style={{ padding: 6 }}>Nada pendente por aqui.</div>}
          {feitos.length > 0 && (
            <>
              <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => setVerFeitos(!verFeitos)}>{verFeitos ? 'Esconder' : 'Ver'} {feitos.length} {feitos.length === 1 ? 'concluído' : 'concluídos'}</button>
              {verFeitos && <div className="card" style={{ padding: '4px 14px' }}><div className="list">{feitos.map(row)}</div></div>}
            </>
          )}
        </div>

        <div>
          <h2 className="h2">{L.area}</h2>
          <div className="cols2">
            {minhasAreas.map((a, k) => {
              const n = items.items.filter((i) => i.area_id === a.id && !i.feito).length
              const on = filtro === a.id
              return (
                <button key={a.id} type="button" aria-pressed={on} onClick={() => setFiltro(on ? null : a.id)}
                  style={{ textAlign: 'left', borderRadius: 18, padding: 14, minHeight: 84, background: TINT[k % 4], border: on ? '2px solid var(--acc)' : '2px solid transparent', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <b style={{ fontSize: 14 }}>{a.nome}</b>
                  <span style={{ fontSize: 12 }}>{n ? `${n} ${n === 1 ? 'pendente' : 'pendentes'}` : 'em dia'}</span>
                </button>
              )
            })}
          </div>
          <form className="card" style={{ padding: 8, display: 'flex', gap: 6 }} onSubmit={(e) => { e.preventDefault(); addArea() }}>
            <input className="inline-input" style={{ padding: '0 8px', fontSize: 14 }} placeholder={L.nova} value={novaArea} onChange={(e) => setNovaArea(e.target.value)} aria-label={L.nova} />
            <button className="icon-btn acc" aria-label={L.nova} disabled={!novaArea.trim()}>{Icon.plus()}</button>
          </form>
          {filtro && <button className="btn danger sm" onClick={() => { areas.del(filtro); items.items.filter((i) => i.area_id === filtro).forEach((i) => items.patch(i.id, { area_id: null })); setFiltro(null) }}>{Icon.trash()} Apagar {areaNome(filtro)}</button>}

          <h2 className="h2">Na agenda · próximos 7 dias</h2>
          {naAgenda.length ? (
            <div className="card" style={{ padding: '4px 14px' }}>
              <div className="list">
                {naAgenda.map((e) => { const d = fromIso(e.data); return (
                  <Link key={e.id} to="/agenda" className="between" style={{ minHeight: 48, fontSize: 13.5 }}><b>{e.titulo}</b><span className="muted" style={{ fontSize: 12 }}>{DIAS_CURTOS[d.getDay()]} {d.getDate()} · {fmtHora(e.inicio)}</span></Link>
                ) })}
              </div>
            </div>
          ) : <div className="muted" style={{ fontSize: 12.5 }}>Compromissos marcados como {frente} na Agenda aparecem aqui.</div>}
        </div>
      </div>

      <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? 'Editar' : L.item}>
        {draft && (
          <>
            <label className="field">O que é<input className="input" autoFocus={!draft.id} value={draft.titulo} placeholder={frente === 'faculdade' ? 'Ex.: Atividade de Algoritmos' : 'Ex.: Revisar erros do pipeline'} onChange={(e) => setDraft({ ...draft, titulo: e.target.value })} /></label>
            <label className="field">Prazo (opcional)<input className="input" type="date" value={draft.prazo} onChange={(e) => setDraft({ ...draft, prazo: e.target.value })} /></label>
            {minhasAreas.length > 0 && (
              <div className="field">{frente === 'faculdade' ? 'Matéria' : 'Projeto'}
                <div className="chips">
                  {minhasAreas.map((a) => <button key={a.id} type="button" className="chip" aria-pressed={draft.area_id === a.id} onClick={() => setDraft({ ...draft, area_id: draft.area_id === a.id ? null : a.id })}>{a.nome}</button>)}
                </div>
              </div>
            )}
            <div className="field">Prioridade<div className="chips">
              <button type="button" className="chip" aria-pressed={!draft.prioridade} onClick={() => setDraft({ ...draft, prioridade: false })}>Normal</button>
              <button type="button" className="chip" aria-pressed={draft.prioridade} onClick={() => setDraft({ ...draft, prioridade: true })}>Alta</button>
            </div></div>
            <label className="field">Anotação<textarea className="input" value={draft.nota} onChange={(e) => setDraft({ ...draft, nota: e.target.value })} placeholder="Link da atividade, sala, detalhes…" /></label>
            <button className="btn" onClick={salvar}>Salvar</button>
            <button className="btn ghost" onClick={bloquearTempo}>{Icon.agenda()} Reservar 1h na agenda pra isso</button>
            {draft.id && <button className="btn danger" onClick={() => { items.del(draft.id!); setDraft(null) }}>{Icon.trash()} Apagar</button>}
          </>
        )}
      </Sheet>
      {toast.node}
    </div>
  )
}
