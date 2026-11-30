import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Check, Icon } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useCollection } from '../lib/store'
import { newId } from '../lib/db'
import { dataLonga, fmtHora, saudacao, todayIso } from '../lib/dates'
import type { EventItem, MealPlanItem, Recipe, Task, Transaction, WorkItem, WorkoutSession, WorkoutTemplate } from '../lib/types'
import { brl0 } from './financas/shared'
import { refeicoesDoDia } from '../lib/feed'
import { usePerfil } from './comida/shared'

export default function Home() {
  const { profile, signOut, updateProfile } = useAuth()
  const [editNome, setEditNome] = useState<string | null>(null)
  const events = useCollection<EventItem>('events')
  const tasks = useCollection<Task>('tasks')
  const plan = useCollection<MealPlanItem>('meal_plan')
  const recipes = useCollection<Recipe>('recipes')
  const sessions = useCollection<WorkoutSession>('workout_sessions')
  const tpls = useCollection<WorkoutTemplate>('workout_templates')
  const work = useCollection<WorkItem>('work_items')
  const ts = useCollection<Transaction>('transactions')
  const [novo, setNovo] = useState('')

  const hoje = todayIso()
  const agora = new Date().getHours() + new Date().getMinutes() / 60
  const perfil = usePerfil()
  const deHoje = [...events.items.filter((e) => e.data === hoje), ...refeicoesDoDia(plan.items, recipes.items, perfil, hoje)].sort((a, b) => a.inicio - b.inicio)
  const proximo = deHoje.find((e) => e.inicio + e.duracao > agora)
  const depois = proximo ? deHoje.find((e) => e.inicio > proximo.inicio) : undefined
  const falta = proximo ? Math.round((proximo.inicio - agora) * 60) : 0

  const refeicoes = plan.items.filter((m) => m.data === hoje)
  const almoco = refeicoes.find((m) => m.refeicao === 'almoco')
  const nomeAlmoco = almoco ? (recipes.items.find((r) => r.id === almoco.recipe_id)?.nome ?? almoco.texto) : null

  const minhas = tasks.items.filter((t) => !t.feito || t.data === hoje)
  const abertas = minhas.filter((t) => !t.feito).length

  const sessHoje = sessions.items.find((x) => x.data === hoje)
  const treinoStatus = sessHoje?.concluido ? `Treino ${tpls.items.find((t) => t.id === sessHoje.template_id)?.nome ?? ''} feito ✓` : tpls.items.length ? 'Ver treino de hoje' : 'Monte sua divisão'
  const prox = work.items.filter((w) => !w.feito && w.prazo && w.prazo >= hoje).sort((a, b) => (a.prazo! < b.prazo! ? -1 : 1))[0]
  const mesAtual = hoje.slice(0, 7)
  const balanco = ts.items.filter((t) => t.data.startsWith(mesAtual)).reduce((acc, t) => acc + (t.tipo === 'entrada' ? t.valor : -t.valor), 0)

  function addTask() {
    const t = novo.trim()
    if (!t) return
    tasks.add({ id: newId(), titulo: t, feito: false, prioridade: false, data: hoje })
    setNovo('')
  }

  const tiles: { to: string; nome: string; status: string; I: () => ReactNode }[] = [
    { to: '/agenda', nome: 'Agenda', status: deHoje.length ? `${deHoje.length} ${deHoje.length === 1 ? 'compromisso' : 'compromissos'} hoje` : 'Dia livre', I: Icon.agenda },
    { to: '/comida', nome: 'Alimentação', status: nomeAlmoco ? `Almoço: ${nomeAlmoco}` : 'Monte seu cardápio', I: Icon.comida },
    { to: '/treino', nome: 'Treino', status: treinoStatus, I: Icon.treino },
    { to: '/estudos', nome: 'Estudos e trabalho', status: prox ? `${prox.titulo}${prox.prazo ? ` · ${prox.prazo === hoje ? 'hoje' : prox.prazo.slice(8) + '/' + prox.prazo.slice(5, 7)}` : ''}` : 'Tudo em dia', I: Icon.estudos },
    { to: '/financas', nome: 'Finanças', status: ts.items.length ? `Balanço do mês ${brl0(balanco)}` : 'Comece cadastrando uma conta', I: Icon.grana },
    { to: '/retrospectiva', nome: 'Retrospectiva', status: 'Seu mês em resumo', I: Icon.star },
    { to: '/temas', nome: 'Sua vibe', status: 'Cores do app', I: Icon.palette }
  ]

  return (
    <div className="page" style={{ gap: 18 }}>
      <div className="between" style={{ alignItems: 'flex-end' }}>
        <div>
          <div className="sub">{dataLonga(new Date())}</div>
          {editNome === null ? (
            <h1 className="h1 row" style={{ fontSize: 32, gap: 8, flexWrap: 'wrap' }}>
              <span>{saudacao()}, {profile?.nome || 'você'}</span>
              <button type="button" className="icon-btn" style={{ width: 34, height: 34, border: 0, background: 'transparent', color: 'var(--mut)' }} aria-label="Editar meu nome" onClick={() => setEditNome(profile?.nome ?? '')}>{Icon.pencil()}</button>
            </h1>
          ) : (
            <form className="row" style={{ marginTop: 6 }} onSubmit={(e) => { e.preventDefault(); updateProfile({ nome: editNome.trim() || 'Você' }); setEditNome(null) }}>
              <input className="input" autoFocus value={editNome} onChange={(e) => setEditNome(e.target.value)} aria-label="Seu nome" placeholder="Como quer ser chamada?" style={{ fontSize: 20, fontWeight: 800 }} onKeyDown={(e) => e.key === 'Escape' && setEditNome(null)} />
              <button className="btn sm">Salvar</button>
            </form>
          )}
        </div>
        <span className="row" style={{ gap: 8 }}>
          <Link to="/notificacoes" className="icon-btn" aria-label="Notificações">{Icon.bell()}</Link>
          <Link to="/temas" className="icon-btn" aria-label="Escolher tema">{Icon.palette()}</Link>
        </span>
      </div>

      <div className="split">
      <div>
      {proximo ? (
        <Link to={proximo.link ?? '/agenda'} style={{ background: 'var(--c2)', borderRadius: 22, padding: 16, display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ width: 60, height: 60, borderRadius: 16, background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
            <b style={{ fontSize: 16 }}>{fmtHora(proximo.inicio)}</b>
            <span style={{ fontSize: 10, fontWeight: 600 }}>{falta > 0 ? (falta >= 60 ? `em ${Math.floor(falta / 60)}h` : `em ${falta} min`) : 'agora'}</span>
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
            <span className="lb" style={{ color: 'var(--ink)' }}>Próximo</span>
            <b style={{ fontSize: 16 }}>{proximo.titulo}</b>
            {depois && <span style={{ fontSize: 12 }}>Depois: {depois.titulo} às {fmtHora(depois.inicio)}</span>}
          </span>
        </Link>
      ) : (
        <Link to="/agenda" className="card pad between">
          <span><b>Nada mais na agenda hoje</b><br /><span className="muted" style={{ fontSize: 12.5 }}>Toque pra planejar o dia</span></span>
          <span style={{ color: 'var(--acc)', fontWeight: 700 }}>Agenda →</span>
        </Link>
      )}

      <h2 className="h2">Seus espaços</h2>
      <div className="tiles">
        {tiles.map((t) => (
          <Link key={t.to} to={t.to} className="card" style={{ padding: 14, minHeight: 112, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
            <span style={{ width: 40, height: 40, borderRadius: 13, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{t.I()}</span>
            <span><b style={{ display: 'block', fontSize: 15 }}>{t.nome}</b><span className="muted" style={{ fontSize: 12 }}>{t.status}</span></span>
          </Link>
        ))}
      </div>

      </div>
      <div>
      <div className="card" style={{ padding: '10px 16px' }}>
        <div className="between" style={{ padding: '6px 0' }}>
          <h2 className="h2" style={{ fontSize: 16 }}>Pra hoje</h2>
          <span className="muted" style={{ fontSize: 12 }}>{abertas ? `${abertas} ${abertas === 1 ? 'aberta' : 'abertas'}` : 'tudo feito'}</span>
        </div>
        <div className="list">
          {minhas.map((t) => (
            <div key={t.id} className="row" style={{ minHeight: 50 }}>
              <Check on={t.feito} label={`Concluir ${t.titulo}`} onToggle={() => tasks.patch(t.id, { feito: !t.feito })} />
              <input className={'inline-input' + (t.feito ? ' done-text' : '')} style={{ fontSize: 14, fontWeight: 600 }} value={t.titulo} aria-label="Tarefa" onChange={(e) => tasks.patch(t.id, { titulo: e.target.value })} />
              <button type="button" className="tag" aria-pressed={t.prioridade} onClick={() => tasks.patch(t.id, { prioridade: !t.prioridade })} style={{ background: t.prioridade ? 'var(--soft)' : '#fff', color: t.prioridade ? 'var(--acc)' : 'var(--mut)', fontWeight: 700 }}>
                {t.prioridade ? 'Alta' : 'Normal'}
              </button>
              <button type="button" className="icon-btn" style={{ width: 36, height: 36, border: 0 }} aria-label={`Apagar ${t.titulo}`} onClick={() => tasks.del(t.id)}>{Icon.trash()}</button>
            </div>
          ))}
          <form className="row" style={{ minHeight: 50 }} onSubmit={(e) => { e.preventDefault(); addTask() }}>
            <span style={{ width: 24, display: 'flex', justifyContent: 'center', color: 'var(--mut)' }}>{Icon.plus()}</span>
            <input className="inline-input" style={{ fontSize: 14 }} placeholder="Adicionar tarefa" value={novo} onChange={(e) => setNovo(e.target.value)} aria-label="Nova tarefa" />
            {novo.trim() && <button className="btn sm">Adicionar</button>}
          </form>
        </div>
      </div>

      </div>
      </div>
      <button className="btn ghost sm only-mobile" style={{ alignSelf: 'center' }} onClick={signOut}>{Icon.logout()} Sair</button>
    </div>
  )
}
