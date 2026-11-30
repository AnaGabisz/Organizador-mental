import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, useToast } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { SIGLA_DIA, addDays, iso, startOfWeek, weekDays, fmtHora, fromIso, DIAS_LONGOS } from '../../lib/dates'
import type { EventItem, MealPlanItem, Recipe } from '../../lib/types'
import { ComidaHeader, usePerfil } from './shared'

type Bloco = { lane: 'Fogão' | 'Forno' | 'Bancada'; ini: number; fim: number; t: string; cor: string }

/** Monta um plano simples: corta tudo primeiro, forno e fogão em paralelo, frios na bancada e monta no fim. */
function planejar(rs: Recipe[], forno: string) {
  const blocos: Bloco[] = []
  const corte = rs.length ? 15 : 0
  if (corte) blocos.push({ lane: 'Bancada', ini: 0, fim: corte, t: 'Cortar e separar', cor: 'var(--c3)' })
  let fogao = 0
  let fornoT = corte
  let banc = corte
  const ord = [...rs].sort((a, b) => b.tempo - a.tempo)
  const cores = ['var(--c1)', 'var(--c2)', 'var(--c4)']
  ord.forEach((r, i) => {
    const cor = cores[i % 3]
    if (['Forno', 'Air fryer'].includes(r.equip)) { blocos.push({ lane: 'Forno', ini: fornoT, fim: fornoT + r.tempo, t: r.nome, cor }); fornoT += r.tempo }
    else if (r.equip === 'Sem fogo') { blocos.push({ lane: 'Bancada', ini: banc, fim: banc + r.tempo, t: r.nome, cor }); banc += r.tempo }
    else { blocos.push({ lane: 'Fogão', ini: fogao, fim: fogao + r.tempo, t: r.nome, cor }); fogao += r.tempo }
  })
  const fim = Math.max(fogao, fornoT, banc)
  if (rs.length) blocos.push({ lane: 'Bancada', ini: Math.max(fim, banc), fim: Math.max(fim, banc) + 15, t: 'Montar marmitas', cor: 'var(--soft)' })
  const total = rs.length ? Math.max(fim, banc) + 15 : 0
  const passos = [...blocos].sort((a, b) => a.ini - b.ini || a.lane.localeCompare(b.lane)).map((b) => ({
    when: b.ini === 0 ? 'Começa primeiro · 0 min' : `${b.lane === 'Bancada' ? 'Na bancada' : b.lane === 'Forno' ? `No ${forno.toLowerCase()}` : 'No fogão'} · ${b.ini} min`,
    t: b.t === 'Cortar e separar' ? 'Corte e separe todos os ingredientes de uma vez.' : b.t === 'Montar marmitas' ? 'Espere amornar, divida nos potes e etiquete com o dia.' : `${b.t} (${b.fim - b.ini} min)`
  }))
  return { blocos, total, passos }
}

export default function Preparo() {
  const plan = useCollection<MealPlanItem>('meal_plan')
  const recipes = useCollection<Recipe>('recipes')
  const events = useCollection<EventItem>('events')
  const p = usePerfil()
  const toast = useToast()
  const [feito, setFeito] = useState<Record<number, boolean>>({})

  // semana que vem a partir do próximo dia de preparo
  const alvo = SIGLA_DIA[p.dia] ?? 0
  const hoje = new Date()
  let prepDate = addDays(startOfWeek(hoje), alvo)
  if (iso(prepDate) < iso(hoje)) prepDate = addDays(prepDate, 7)
  // receitas dos 7 dias a partir do próximo preparo; se ainda não tiver nada lá, usa a semana atual
  const proxima = Array.from({ length: 7 }, (_, i) => iso(addDays(prepDate, i)))
  const temNaProxima = plan.items.some((m) => proxima.includes(m.data) && m.recipe_id)
  const semana = temNaProxima ? proxima : weekDays(hoje).map(iso)
  const ids = Array.from(new Set(plan.items.filter((m) => semana.includes(m.data) && m.recipe_id).map((m) => m.recipe_id!)))
  const rs = ids.map((id) => recipes.items.find((r) => r.id === id)).filter(Boolean) as Recipe[]
  const forno = p.equip.includes('Forno') ? 'Forno' : p.equip.includes('Air fryer') ? 'Air fryer' : 'Forno'
  const { blocos, total, passos } = planejar(rs, forno)
  const disp = (parseInt(p.tempo, 10) || 2) * 60
  const porcoes = plan.items.filter((m) => semana.includes(m.data) && m.recipe_id).length
  const jaNaAgenda = events.items.some((e) => e.data === iso(prepDate) && e.titulo === 'Preparo das marmitas')

  function agendar() {
    events.add({ id: newId(), data: iso(prepDate), inicio: 10, duracao: Math.max(0.5, Math.round((total / 60) * 2) / 2), titulo: 'Preparo das marmitas', categoria: 'pessoal', tipo_treino: null, cor: null, nota: rs.map((r) => r.nome).join(', ') })
    toast.show(`Na agenda: ${DIAS_LONGOS[prepDate.getDay()].toLowerCase()} às 10h`, <Link to="/agenda">Ver</Link>)
  }

  const escala = Math.max(total, 60)
  const lanes: Bloco['lane'][] = ['Fogão', 'Forno', 'Bancada']

  return (
    <div className="page">
      <ComidaHeader sub="dia de preparo" />
      {rs.length === 0 ? (
        <div className="card pad" style={{ fontSize: 14, lineHeight: 1.5 }}>
          Ainda não tem receitas no cardápio desta semana nem da próxima.
          <br /><Link to="/comida" style={{ color: 'var(--acc)', fontWeight: 700 }}>Montar o cardápio →</Link>
        </div>
      ) : (
        <>
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="lb">{DIAS_LONGOS[prepDate.getDay()]}, {fromIso(iso(prepDate)).getDate()} · plano da semana</span>
            <b style={{ fontSize: 22 }}>{fmtHora(total / 60).replace(/h$/, 'h')} de cozinha</b>
            <span style={{ fontSize: 12.5, color: total <= disp ? 'var(--ok)' : 'var(--bad)', fontWeight: 600 }}>
              {total <= disp ? `Cabe nas suas ${p.tempo}` : `Passa das suas ${p.tempo} — tire uma receita ou divida em dois dias`}
            </span>
            <span className="muted" style={{ fontSize: 12.5 }}>{rs.length} receitas · {porcoes} refeições no cardápio</span>
          </div>
          <div className="card" style={{ padding: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '64px minmax(0,1fr)', rowGap: 10, alignItems: 'center' }}>
              <span />
              <div className="between muted" style={{ fontSize: 10 }}><span>0</span><span>{Math.round(escala / 2)}</span><span>{escala} min</span></div>
              {lanes.map((l) => (
                <div key={l} style={{ display: 'contents' }}>
                  <span className="muted" style={{ fontSize: 11.5, fontWeight: 700 }}>{l === 'Forno' ? forno : l}</span>
                  <div style={{ position: 'relative', height: 34, background: 'var(--bg)', borderRadius: 9 }}>
                    {blocos.filter((b) => b.lane === l).map((b, i) => (
                      <span key={i} title={b.t} style={{ position: 'absolute', top: 3, bottom: 3, left: `${(b.ini / escala) * 100}%`, width: `calc(${((b.fim - b.ini) / escala) * 100}% - 3px)`, background: b.cor, borderRadius: 7, padding: '0 6px', display: 'flex', alignItems: 'center', fontSize: 10, fontWeight: 700, overflow: 'hidden', whiteSpace: 'nowrap' }}>{b.t}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="lb">Ordem de preparo</div>
          {passos.map((s, i) => (
            <div key={i} className="card row" style={{ padding: '12px 14px', alignItems: 'flex-start', gap: 12 }}>
              <Check on={!!feito[i]} label={`Concluir: ${s.t}`} onToggle={() => setFeito((f) => ({ ...f, [i]: !f[i] }))} />
              <span><span className="muted" style={{ fontSize: 11, fontWeight: 700 }}>{s.when}</span><br /><span className={feito[i] ? 'done-text' : ''} style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.4 }}>{s.t}</span></span>
            </div>
          ))}
          <button className="btn" onClick={agendar} disabled={jaNaAgenda}>{jaNaAgenda ? 'Já está na sua agenda ✓' : `Colocar na agenda (${DIAS_LONGOS[prepDate.getDay()].toLowerCase()}, 10h)`}</button>
        </>
      )}
      {toast.node}
    </div>
  )
}
