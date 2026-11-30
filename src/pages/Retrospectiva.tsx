import { useState } from 'react'
import { Icon } from '../components/ui'
import { useCollection } from '../lib/store'
import { MESES, todayIso } from '../lib/dates'
import type { Activity, EventItem, MealPlanItem, Task, Transaction, WorkItem, WorkoutSession } from '../lib/types'
import { brl0 } from './financas/shared'

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

export default function Retrospectiva() {
  // nos primeiros dias do mês mostra o mês que acabou; depois, o mês atual
  const [ref, setRef] = useState(() => { const d = new Date(); return d.getDate() <= 3 ? new Date(d.getFullYear(), d.getMonth() - 1, 1) : new Date(d.getFullYear(), d.getMonth(), 1) })
  const sessions = useCollection<WorkoutSession>('workout_sessions')
  const acts = useCollection<Activity>('activities')
  const events = useCollection<EventItem>('events')
  const plan = useCollection<MealPlanItem>('meal_plan')
  const tasks = useCollection<Task>('tasks')
  const work = useCollection<WorkItem>('work_items')
  const ts = useCollection<Transaction>('transactions')
  const hoje = todayIso()

  const stats = (mes: string) => {
    const doM = (d: string | null) => !!d && d.startsWith(mes)
    const treinos = new Set([...sessions.items.filter((s) => doM(s.data) && (s.concluido || Object.values(s.sets).some((l) => l.some((x) => x.feito)))).map((s) => s.data), ...acts.items.filter((a) => doM(a.data)).map((a) => a.data), ...events.items.filter((e) => e.categoria === 'treino' && doM(e.data) && e.data <= hoje).map((e) => e.data)]).size
    const minutos = acts.items.filter((a) => doM(a.data)).reduce((s, a) => s + a.minutos, 0)
    const compromissos = events.items.filter((e) => doM(e.data)).length
    const refeicoes = plan.items.filter((m) => doM(m.data) && (m.recipe_id || m.texto)).length
    const entregas = work.items.filter((w) => w.feito && doM(w.prazo)).length
    const entregasTotal = work.items.filter((w) => doM(w.prazo)).length
    const tarefas = tasks.items.filter((t) => t.feito && doM(t.data)).length
    const desp = ts.items.filter((t) => t.tipo === 'despesa' && doM(t.data))
    const gastos = desp.reduce((s, t) => s + t.valor, 0)
    const porCat = Object.entries(desp.reduce<Record<string, number>>((a, t) => ({ ...a, [t.categoria]: (a[t.categoria] ?? 0) + t.valor }), {})).sort((a, b) => b[1] - a[1])
    return { treinos, minutos, compromissos, refeicoes, entregas, entregasTotal, tarefas, gastos, topCat: porCat[0] }
  }
  const mes = key(ref)
  const s = stats(mes)
  const ant = stats(key(new Date(ref.getFullYear(), ref.getMonth() - 1, 1)))
  const delta = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : null)
  const dg = delta(s.gastos, ant.gastos)
  const dt = s.treinos - ant.treinos
  const vazio = !s.treinos && !s.compromissos && !s.refeicoes && !s.gastos && !s.tarefas && !s.entregas

  const tile = (bg: string, lb: string, big: string | number, txt: string, h: number) => (
    <div style={{ background: bg, borderRadius: 22, padding: 16, minHeight: h, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
      <span className="lb" style={{ color: 'var(--ink)' }}>{lb}</span>
      <span><b style={{ display: 'block', fontSize: String(big).length > 7 ? 28 : String(big).length > 4 ? 34 : 44, lineHeight: 1.05, letterSpacing: '-.02em', wordBreak: 'break-word' }}>{big}</b><span style={{ fontSize: 13 }}>{txt}</span></span>
    </div>
  )

  return (
    <div className="page">
      <div className="between" style={{ alignItems: 'flex-end' }}>
        <div>
          <div className="sub">retrospectiva</div>
          <h1 className="h1" style={{ fontSize: 40 }}>Seu {MESES[ref.getMonth()]}</h1>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" aria-label="Mês anterior" onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() - 1, 1))}>{Icon.prev()}</button>
          <button className="icon-btn" aria-label="Próximo mês" disabled={mes >= hoje.slice(0, 7)} onClick={() => setRef(new Date(ref.getFullYear(), ref.getMonth() + 1, 1))}>{Icon.next()}</button>
        </div>
      </div>
      {vazio ? <div className="card pad muted" style={{ fontSize: 14, lineHeight: 1.5 }}>Ainda não tem nada registrado nesse mês. Conforme você usar a agenda, o treino, a alimentação e as finanças, o resumo aparece aqui.</div> : (
        <div className="masonry">
          {tile('var(--c2)', 'Treino', s.treinos, `${s.treinos === 1 ? 'dia treinado' : 'dias treinados'}${dt ? ` · ${dt > 0 ? '+' : ''}${dt} que o mês anterior` : ''}${s.minutos ? ` · ${s.minutos} min de atividades` : ''}`, 180)}
          {tile('var(--c1)', 'Agenda', s.compromissos, 'compromissos', 130)}
          {tile('var(--c3)', 'Alimentação', s.refeicoes, 'refeições planejadas', 140)}
          {tile('#fff', 'Estudos e trabalho', s.entregasTotal ? `${s.entregas} de ${s.entregasTotal}` : s.entregas, 'entregas concluídas', 140)}
          {tile('var(--c4)', 'Finanças', brl0(s.gastos), `gastos${dg != null ? ` · ${dg > 0 ? '+' : ''}${dg}% que o mês anterior` : ''}${s.topCat ? ` · mais em ${s.topCat[0].toLowerCase()}` : ''}`, 180)}
          {tile('var(--soft)', 'Pra hoje', s.tarefas, 'tarefas concluídas', 120)}
        </div>
      )}
      <div className="muted" style={{ fontSize: 12 }}>Dica: tire um print pra guardar ou postar.</div>
    </div>
  )
}
