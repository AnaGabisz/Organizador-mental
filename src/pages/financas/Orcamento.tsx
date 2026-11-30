import { useState } from 'react'
import { Icon } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { MESES, todayIso } from '../../lib/dates'
import type { Budget, Transaction } from '../../lib/types'
import { FinHeader, brl0, doMes, orcamentoSugerido, parseValor } from './shared'

export default function Orcamento() {
  const budgets = useCollection<Budget>('budgets')
  const ts = useCollection<Transaction>('transactions')
  const [nova, setNova] = useState('')
  const mes = todayIso().slice(0, 7)
  const despesas = doMes(ts.items, mes).filter((t) => t.tipo === 'despesa')
  const gastoDe = (c: string) => despesas.filter((t) => t.categoria === c).reduce((s, t) => s + t.valor, 0)
  const linhas = budgets.items.map((b) => {
    const g = gastoDe(b.categoria)
    const p = b.limite > 0 ? g / b.limite : g > 0 ? 2 : 0
    return { b, g, p }
  })
  const fora = linhas.filter((l) => l.p > 1).length
  const semOrc = Array.from(new Set(despesas.map((t) => t.categoria))).filter((c) => !budgets.items.some((b) => b.categoria === c))

  function add(c: string) {
    const n = c.trim()
    if (!n || budgets.items.some((b) => b.categoria.toLowerCase() === n.toLowerCase())) return
    budgets.add({ id: newId(), categoria: n, limite: 0 })
    setNova('')
  }

  return (
    <div className="page">
      <FinHeader sub={`orçamento de ${MESES[new Date().getMonth()]}`} />
      {budgets.loaded && budgets.items.length === 0 ? (
        <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14, lineHeight: 1.5 }}>
          <b style={{ fontSize: 16 }}>Defina quanto quer gastar por categoria</b>
          Comece com categorias sugeridas e ajuste os valores tocando neles.
          <button className="btn" onClick={() => budgets.addMany(orcamentoSugerido())}>Usar categorias sugeridas</button>
        </div>
      ) : (
        <>
          <div className="cols2">
            <div style={{ background: 'var(--ok-bg)', color: 'var(--ok)', borderRadius: 16, padding: 12 }}><b style={{ fontSize: 22 }}>{linhas.length - fora}</b><div style={{ fontSize: 11.5, fontWeight: 600 }}>dentro do orçamento</div></div>
            <div style={{ background: 'var(--bad-bg)', color: 'var(--bad)', borderRadius: 16, padding: 12 }}><b style={{ fontSize: 22 }}>{fora}</b><div style={{ fontSize: 11.5, fontWeight: 600 }}>passaram do limite</div></div>
          </div>
          <div className="muted" style={{ fontSize: 12.5 }}>Toque no valor do orçamento pra editar. Tudo salva sozinho.</div>
          <div className="tiles" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {linhas.map(({ b, g, p }) => {
              const over = p > 1
              return (
                <div key={b.id} className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="between">
                    <b style={{ fontSize: 15 }}>{b.categoria}</b>
                    <span className="row" style={{ gap: 4 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 10, background: over ? 'var(--bad-bg)' : 'var(--ok-bg)', color: over ? 'var(--bad)' : 'var(--ok)' }}>{over ? 'Fora do orçamento' : 'Dentro'}</span>
                      <button className="icon-btn" style={{ width: 30, height: 30, border: 0 }} aria-label={`Apagar ${b.categoria}`} onClick={() => budgets.del(b.id)}>{Icon.trash()}</button>
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 4, background: 'var(--soft)', overflow: 'hidden' }}>
                    <div style={{ height: 8, width: `${Math.min(100, p * 100)}%`, background: over ? '#D9534A' : p > 0.8 ? '#E0A526' : '#2F9E6A' }} />
                  </div>
                  <div className="between muted" style={{ fontSize: 12.5 }}>
                    <span>Gasto <b style={{ color: 'var(--ink)' }}>{brl0(g)}</b> · {Math.round(p * 100)}%</span>
                    <label className="row" style={{ gap: 4 }}>de R$
                      <input className="input" style={{ width: 80, minHeight: 34, textAlign: 'center', fontWeight: 700, fontSize: 13, padding: '0 6px' }} inputMode="numeric" aria-label={`Orçamento de ${b.categoria}`} value={b.limite || ''} placeholder="0" onChange={(e) => budgets.patch(b.id, { limite: parseValor(e.target.value) })} />
                    </label>
                  </div>
                </div>
              )
            })}
          </div>
          {semOrc.length > 0 && (
            <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="lb">Gastos sem orçamento</span>
              <div className="chips">{semOrc.map((c) => <button key={c} className="chip" onClick={() => add(c)}>{Icon.plus()} {c}</button>)}</div>
            </div>
          )}
          <form className="card" style={{ padding: 8, display: 'flex', gap: 6 }} onSubmit={(e) => { e.preventDefault(); add(nova) }}>
            <input className="inline-input" style={{ padding: '0 8px', fontSize: 14 }} placeholder="Nova categoria" value={nova} onChange={(e) => setNova(e.target.value)} aria-label="Nova categoria" />
            <button className="icon-btn acc" aria-label="Adicionar categoria" disabled={!nova.trim()}>{Icon.plus()}</button>
          </form>
        </>
      )}
    </div>
  )
}
