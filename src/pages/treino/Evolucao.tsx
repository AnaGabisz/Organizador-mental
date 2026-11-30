import { useState } from 'react'
import { Icon } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { useCollection } from '../../lib/store'
import { MESES, addDays, iso, startOfWeek, todayIso } from '../../lib/dates'
import type { Activity, EventItem, WorkoutSession } from '../../lib/types'
import { TreinoHeader } from './shared'

export default function Evolucao() {
  const { profile, updateProfile } = useAuth()
  const sessions = useCollection<WorkoutSession>('workout_sessions')
  const acts = useCollection<Activity>('activities')
  const events = useCollection<EventItem>('events')
  const hoje = todayIso()
  const [ref, setRef] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const meta = profile?.prefs?.metaTreinos ?? 4

  const musc = new Set(sessions.items.filter((s) => s.concluido || Object.values(s.sets).some((l) => l.some((x) => x.feito))).map((s) => s.data))
  const ativ = new Set([
    ...acts.items.map((a) => a.data),
    ...events.items.filter((e) => e.categoria === 'treino' && e.data <= hoje && e.tipo_treino !== 'Musculação').map((e) => e.data)
  ])
  events.items.filter((e) => e.categoria === 'treino' && e.data <= hoje && e.tipo_treino === 'Musculação').forEach((e) => musc.add(e.data))

  const mesKey = iso(ref).slice(0, 7)
  const diasMes = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate()
  const offset = ref.getDay()
  const ativosMes = new Set([...musc, ...ativ].filter((d) => d.startsWith(mesKey)))
  const muscMes = [...musc].filter((d) => d.startsWith(mesKey)).length

  // semanas seguidas batendo a meta
  let seguidas = 0
  for (let w = 1; w < 52; w++) {
    const ini = addDays(startOfWeek(new Date()), -7 * w)
    const dias = Array.from({ length: 7 }, (_, i) => iso(addDays(ini, i)))
    if (dias.filter((d) => musc.has(d) || ativ.has(d)).length >= meta) seguidas++
    else break
  }

  const semanas = Array.from({ length: 6 }, (_, k) => {
    const ini = addDays(startOfWeek(new Date()), -7 * (5 - k))
    const dias = Array.from({ length: 7 }, (_, i) => iso(addDays(ini, i)))
    return { label: `${ini.getDate()}/${ini.getMonth() + 1}`, m: dias.filter((d) => musc.has(d)).length, a: dias.filter((d) => ativ.has(d) && !musc.has(d)).length }
  })
  const maxBar = Math.max(meta, ...semanas.map((s) => s.m + s.a), 1)

  // progressão por exercício (maior carga de cada dia)
  const hist: Record<string, { data: string; kg: number }[]> = {}
  ;[...sessions.items].sort((a, b) => (a.data < b.data ? -1 : 1)).forEach((s) => {
    Object.entries(s.sets).forEach(([nome, l]) => {
      const kg = Math.max(...l.map((x) => x.kg ?? 0))
      if (kg > 0) (hist[nome] ??= []).push({ data: s.data, kg })
    })
  })
  const subiram = Object.entries(hist).filter(([, h]) => h.length >= 2 && h[h.length - 1].kg > h[0].kg)
    .map(([n, h]) => ({ n, de: h[0].kg, para: h[h.length - 1].kg, pct: Math.round(((h[h.length - 1].kg - h[0].kg) / h[0].kg) * 100) })).sort((a, b) => b.pct - a.pct).slice(0, 5)
  const parados = Object.entries(hist).filter(([, h]) => h.length >= 3 && h.slice(-3).every((x) => x.kg === h[h.length - 1].kg))
    .map(([n, h]) => ({ n, kg: h[h.length - 1].kg, vezes: h.slice().reverse().findIndex((x) => x.kg !== h[h.length - 1].kg) === -1 ? h.length : h.slice().reverse().findIndex((x) => x.kg !== h[h.length - 1].kg) })).slice(0, 5)

  return (
    <div className="page">
      <TreinoHeader sub={`${MESES[ref.getMonth()]} de ${ref.getFullYear()}`} />
      <div className="cols3">
        {[[ativosMes.size, 'dias ativos'], [muscMes, 'de musculação'], [seguidas, seguidas === 1 ? 'semana na meta' : 'semanas na meta']].map(([v, l]) => (
          <div key={l} className="card" style={{ padding: 12 }}><b style={{ fontSize: 24 }}>{v}</b><div className="muted" style={{ fontSize: 11 }}>{l}</div></div>
        ))}
      </div>

      <div className="split">
        <div>
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="between">
              <button className="icon-btn" aria-label="Mês anterior" onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() - 1, 1))}>{Icon.prev()}</button>
              <b style={{ textTransform: 'capitalize' }}>{MESES[ref.getMonth()]}</b>
              <button className="icon-btn" aria-label="Próximo mês" onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() + 1, 1))}>{Icon.next()}</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', textAlign: 'center', fontSize: 10.5, color: 'var(--mut)' }}>{['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', rowGap: 4, textAlign: 'center' }}>
              {Array.from({ length: offset }, (_, i) => <span key={'x' + i} />)}
              {Array.from({ length: diasMes }, (_, i) => {
                const k = `${mesKey}-${String(i + 1).padStart(2, '0')}`
                return (
                  <div key={k} style={{ height: 38, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 9, border: k === hoje ? '1.5px solid var(--ink)' : '1.5px solid transparent' }}>
                    <span style={{ fontSize: 12 }}>{i + 1}</span>
                    <span className="row" style={{ gap: 2, height: 5 }}>
                      <span className="dot" style={{ width: 5, height: 5, background: musc.has(k) ? 'var(--acc)' : 'transparent' }} />
                      <span className="dot" style={{ width: 5, height: 5, background: ativ.has(k) ? 'var(--d3)' : 'transparent' }} />
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="chips muted" style={{ gap: 14, fontSize: 11 }}>
              <span className="row" style={{ gap: 5 }}><span className="dot" style={{ width: 7, height: 7, background: 'var(--acc)' }} />Musculação</span>
              <span className="row" style={{ gap: 5 }}><span className="dot" style={{ width: 7, height: 7, background: 'var(--d3)' }} />Atividade</span>
            </div>
          </div>

          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="between"><span className="lb">Dias de treino por semana</span>
              <span className="row" style={{ gap: 4, fontSize: 12 }}>meta
                <button className="icon-btn" style={{ width: 30, height: 30 }} aria-label="Diminuir meta" onClick={() => updateProfile({ prefs: { ...(profile?.prefs ?? {}), metaTreinos: Math.max(1, meta - 1) } })}>−</button>
                <b>{meta}</b>
                <button className="icon-btn" style={{ width: 30, height: 30 }} aria-label="Aumentar meta" onClick={() => updateProfile({ prefs: { ...(profile?.prefs ?? {}), metaTreinos: Math.min(7, meta + 1) } })}>+</button>
              </span>
            </div>
            <div style={{ position: 'relative', height: 120, display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 8, alignItems: 'end' }}>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: `${(meta / maxBar) * 100}%`, borderTop: '1.5px dashed var(--mut)' }} />
              {semanas.map((s) => (
                <div key={s.label} title={`${s.m} musculação, ${s.a} atividade`} style={{ height: `${((s.m + s.a) / maxBar) * 100}%`, minHeight: 2, display: 'flex', flexDirection: 'column', borderRadius: 8, overflow: 'hidden' }}>
                  <span style={{ flex: s.a, background: 'var(--d3)' }} /><span style={{ flex: s.m, background: 'var(--acc)' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0,1fr))', gap: 8, textAlign: 'center', fontSize: 10.5, color: 'var(--mut)' }}>{semanas.map((s) => <span key={s.label}>{s.label}</span>)}</div>
          </div>
        </div>

        <div>
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="lb" style={{ color: 'var(--ok)' }}>Subiram</span>
            {subiram.length ? subiram.map((s) => <div key={s.n} style={{ fontSize: 13.5, fontWeight: 600 }}>{s.n}<div style={{ fontSize: 11.5, color: 'var(--acc)', fontWeight: 700 }}>+{s.pct}% · {s.de} → {s.para} kg</div></div>)
              : <span className="muted" style={{ fontSize: 12.5 }}>Registre as cargas por algumas semanas pra ver sua evolução aqui.</span>}
          </div>
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="lb">Parados</span>
            {parados.length ? parados.map((s) => <div key={s.n} style={{ fontSize: 13.5, fontWeight: 600 }}>{s.n}<div className="muted" style={{ fontSize: 11.5 }}>{s.kg} kg há {s.vezes} treinos · hora de tentar subir?</div></div>)
              : <span className="muted" style={{ fontSize: 12.5 }}>Nenhum exercício travado. Boa!</span>}
          </div>
        </div>
      </div>
    </div>
  )
}
