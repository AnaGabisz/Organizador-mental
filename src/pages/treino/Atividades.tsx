import { useState } from 'react'
import { Icon, useToast } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { DIAS_CURTOS, fromIso, todayIso } from '../../lib/dates'
import type { Activity, EventItem } from '../../lib/types'
import { TIPOS_ATIVIDADE, TreinoHeader } from './shared'

const CORES = ['var(--d1)', 'var(--c1)', 'var(--d2)', 'var(--ink)', 'var(--d3)', 'var(--c2)', 'var(--d4)', 'var(--c3)']

export default function Atividades() {
  const acts = useCollection<Activity>('activities')
  const events = useCollection<EventItem>('events')
  const toast = useToast()
  const hoje = todayIso()
  const [tipo, setTipo] = useState('Pilates')
  const [data, setData] = useState(hoje)
  const [min, setMin] = useState('')
  const [nota, setNota] = useState('')

  // atividades registradas aqui + treinos marcados na agenda (que já aconteceram)
  const daAgenda = events.items
    .filter((e) => e.categoria === 'treino' && e.data <= hoje && e.tipo_treino && e.tipo_treino !== 'Musculação')
    .map((e) => ({ id: e.id, data: e.data, tipo: e.tipo_treino!, minutos: Math.round(e.duracao * 60), nota: e.titulo, agenda: true }))
  const todas = [...acts.items.map((a) => ({ ...a, agenda: false })), ...daAgenda].sort((a, b) => (a.data < b.data ? 1 : -1))
  const mes = hoje.slice(0, 7)
  const doMes = todas.filter((a) => a.data.startsWith(mes))
  const minutos = doMes.reduce((s, a) => s + a.minutos, 0)
  const porTipo = Object.entries(doMes.reduce<Record<string, number>>((acc, a) => ({ ...acc, [a.tipo]: (acc[a.tipo] ?? 0) + a.minutos }), {})).sort((a, b) => b[1] - a[1])

  function salvar() {
    const m = Number(min.replace(/\D/g, ''))
    if (!m) return
    acts.add({ id: newId(), data, tipo, minutos: m, nota: nota.trim() || null })
    setMin('')
    setNota('')
    toast.show(`${tipo} registrado`)
  }

  return (
    <div className="page">
      <TreinoHeader sub="tudo além da musculação" />
      <div className="cols3">
        <div style={{ background: 'var(--c1)', borderRadius: 16, padding: 12 }}><b style={{ fontSize: 24 }}>{doMes.length}</b><div style={{ fontSize: 11 }}>atividades no mês</div></div>
        <div style={{ background: 'var(--c2)', borderRadius: 16, padding: 12 }}><b style={{ fontSize: 24 }}>{minutos}</b><div style={{ fontSize: 11 }}>minutos no mês</div></div>
        <div style={{ background: 'var(--acc)', color: '#fff', borderRadius: 16, padding: 12 }}><b style={{ fontSize: porTipo[0] && porTipo[0][0].length > 8 ? 17 : 24 }}>{porTipo[0]?.[0] ?? '—'}</b><div style={{ fontSize: 11 }}>mais feita</div></div>
      </div>

      <div className="split">
        <div>
          {porTipo.length > 0 && (
            <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span className="lb">Este mês por tipo · minutos</span>
              <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 }}>
                {porTipo.map(([t, m], i) => <span key={t} style={{ flex: m, background: CORES[i % CORES.length] }} />)}
              </div>
              <div className="chips" style={{ gap: '6px 12px', fontSize: 11.5 }}>
                {porTipo.map(([t, m], i) => <span key={t} className="row" style={{ gap: 5 }}><span className="dot" style={{ width: 8, height: 8, background: CORES[i % CORES.length] }} />{t} {m}</span>)}
              </div>
            </div>
          )}

          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b style={{ fontSize: 18 }}>Registrar atividade</b>
            <div className="chips">{TIPOS_ATIVIDADE.map((t) => <button key={t} type="button" className="chip" aria-pressed={t === tipo} onClick={() => setTipo(t)}>{t}</button>)}</div>
            <div className="cols2">
              <label className="field">Data<input className="input" type="date" value={data} max={hoje} onChange={(e) => e.target.value && setData(e.target.value)} /></label>
              <label className="field">Duração (min)<input className="input" inputMode="numeric" placeholder="30" value={min} onChange={(e) => setMin(e.target.value)} /></label>
            </div>
            <input className="input" placeholder="Anotação (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} aria-label="Anotação" />
            <button className="btn" onClick={salvar} disabled={!Number(min.replace(/\D/g, ''))}>Salvar {tipo.toLowerCase()}</button>
          </div>
        </div>

        <div>
          <h2 className="h2">Últimas atividades</h2>
          {todas.length === 0 ? <div className="empty">Nada registrado ainda.</div> : (
            <div className="card" style={{ padding: '4px 14px' }}>
              <div className="list">
                {todas.slice(0, 20).map((a) => {
                  const d = fromIso(a.data)
                  return (
                    <div key={a.id} className="row" style={{ minHeight: 56 }}>
                      <span style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--c2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, flex: 'none' }}>{a.tipo[0]}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ fontSize: 14 }}>{a.tipo}</b>
                        <div className="muted" style={{ fontSize: 11.5 }}>{DIAS_CURTOS[d.getDay()]}, {d.getDate()}/{d.getMonth() + 1} · {a.minutos} min{a.agenda ? ' · da agenda' : ''}{!a.agenda && a.nota ? ` · ${a.nota}` : ''}</div>
                      </span>
                      {!a.agenda && <button className="icon-btn" style={{ width: 34, height: 34, border: 0 }} aria-label={`Apagar ${a.tipo}`} onClick={() => acts.del(a.id)}>{Icon.trash()}</button>}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      {toast.node}
    </div>
  )
}
