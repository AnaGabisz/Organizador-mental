import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, Sheet } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { MESES, fromIso, todayIso } from '../../lib/dates'
import type { Account, Budget, Transaction } from '../../lib/types'
import { CORES_BANCO, ColorPicker, FinHeader, brl, brl0, doMes, parseValor } from './shared'

export function saldoConta(a: Account, ts: Transaction[]) {
  return ts.filter((t) => t.conta_id === a.id && !t.cartao_id && t.pago).reduce((s, t) => s + (t.tipo === 'entrada' ? t.valor : -t.valor), a.saldo_inicial)
}

type Draft = { id: string | null; nome: string; cor: string; saldo: string }

export default function Visao() {
  const accounts = useCollection<Account>('accounts')
  const ts = useCollection<Transaction>('transactions')
  const budgets = useCollection<Budget>('budgets')
  const [draft, setDraft] = useState<Draft | null>(null)
  const hoje = todayIso()
  const mes = hoje.slice(0, 7)
  const doMesAtual = doMes(ts.items, mes)
  const entradas = doMesAtual.filter((t) => t.tipo === 'entrada').reduce((s, t) => s + t.valor, 0)
  const despesas = doMesAtual.filter((t) => t.tipo === 'despesa').reduce((s, t) => s + t.valor, 0)
  const total = accounts.items.reduce((s, a) => s + saldoConta(a, ts.items), 0)
  const estouros = budgets.items.map((b) => ({ b, gasto: doMesAtual.filter((t) => t.tipo === 'despesa' && t.categoria === b.categoria).reduce((s, t) => s + t.valor, 0) })).filter((x) => x.b.limite > 0 && x.gasto > x.b.limite)
  const aPagar = doMesAtual.filter((t) => t.tipo === 'despesa' && !t.pago && !t.cartao_id).sort((a, b) => (a.data < b.data ? -1 : 1)).slice(0, 4)

  function salvar() {
    if (!draft) return
    const row = { nome: draft.nome.trim() || 'Conta', cor: draft.cor, saldo_inicial: parseValor(draft.saldo) }
    if (draft.id) accounts.patch(draft.id, row)
    else accounts.add({ id: newId(), ...row })
    setDraft(null)
  }

  return (
    <div className="page">
      <FinHeader sub={MESES[new Date().getMonth()]} />
      <div className="split">
        <div>
          <div>
            <div className="sub">Saldo em contas</div>
            <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: '-.02em' }}>{brl(total)}</div>
            <div className="muted" style={{ fontSize: 12 }}>Atualiza sozinho quando você marca algo como pago</div>
          </div>
          <div className="cols2">
            <Link to="/financas/transacoes?novo=entrada" className="card row" style={{ minHeight: 48, padding: '0 14px', fontWeight: 700, fontSize: 13.5 }}><span style={{ color: 'var(--ok)', fontSize: 18 }}>+</span>Entrada</Link>
            <Link to="/financas/transacoes?novo=despesa" className="card row" style={{ minHeight: 48, padding: '0 14px', fontWeight: 700, fontSize: 13.5 }}><span style={{ color: 'var(--bad)', fontSize: 18 }}>−</span>Despesa</Link>
          </div>

          <div className="between"><h2 className="h2">Contas</h2><button className="btn ghost sm" onClick={() => setDraft({ id: null, nome: '', cor: CORES_BANCO[0], saldo: '' })}>{Icon.plus()} Conta</button></div>
          {accounts.items.length === 0 ? (
            <div className="card pad muted" style={{ fontSize: 13 }}>Cadastre suas contas (banco, VR/VA, carteira) com o saldo de hoje. A partir daí o app acompanha sozinho.</div>
          ) : (
            <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
              {accounts.items.map((a) => (
                <button key={a.id} type="button" onClick={() => setDraft({ id: a.id, nome: a.nome, cor: a.cor, saldo: String(a.saldo_inicial).replace('.', ',') })} className="card"
                  style={{ flex: 'none', width: 150, minHeight: 96, padding: 14, textAlign: 'left', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderTop: `5px solid ${a.cor}` }}>
                  <span className="row" style={{ gap: 6, fontSize: 13, fontWeight: 700 }}><span className="dot" style={{ background: a.cor }} />{a.nome}</span>
                  <b style={{ fontSize: 16 }}>{brl0(saldoConta(a, ts.items))}</b>
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <b style={{ fontSize: 17, textTransform: 'capitalize' }}>{MESES[new Date().getMonth()]}</b>
            <div className="between" style={{ fontSize: 14 }}><span className="muted">Entradas</span><b style={{ color: 'var(--ok)' }}>+ {brl(entradas)}</b></div>
            <div className="between" style={{ fontSize: 14 }}><span className="muted">Despesas</span><b style={{ color: 'var(--bad)' }}>− {brl(despesas)}</b></div>
            <div style={{ height: 1, background: 'var(--line)' }} />
            <div className="between" style={{ fontSize: 15 }}><b>Balanço</b><b>{brl(entradas - despesas)}</b></div>
          </div>
          {estouros.map(({ b, gasto }) => (
            <Link key={b.id} to="/financas/orcamento" className="between" style={{ background: 'var(--bad-bg)', color: 'var(--bad)', borderRadius: 18, padding: '14px 16px' }}>
              <span><b style={{ fontSize: 14 }}>{b.categoria} passou do orçamento</b><br /><span style={{ fontSize: 12 }}>{brl0(gasto)} de {brl0(b.limite)}</span></span><b>Ver →</b>
            </Link>
          ))}
          {aPagar.length > 0 && (
            <div className="card" style={{ padding: '6px 16px' }}>
              <div className="lb" style={{ padding: '8px 0 4px' }}>A pagar este mês</div>
              <div className="list">
                {aPagar.map((t) => { const d = fromIso(t.data); return (
                  <Link key={t.id} to="/financas/transacoes" className="between" style={{ minHeight: 46, fontSize: 14 }}><span>{t.descricao}<span className="muted" style={{ fontSize: 12 }}> · dia {d.getDate()}</span></span><b>{brl(t.valor)}</b></Link>
                ) })}
              </div>
            </div>
          )}
        </div>
      </div>

      <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? 'Editar conta' : 'Nova conta'}>
        {draft && (
          <>
            <label className="field">Nome<input className="input" autoFocus={!draft.id} value={draft.nome} placeholder="Ex.: Nubank, VR/VA, Carteira" onChange={(e) => setDraft({ ...draft, nome: e.target.value })} /></label>
            <label className="field">Saldo de hoje (R$)<input className="input" inputMode="decimal" value={draft.saldo} placeholder="0,00" onChange={(e) => setDraft({ ...draft, saldo: e.target.value })} /></label>
            <div className="field">Cor<ColorPicker value={draft.cor} onChange={(c) => setDraft({ ...draft, cor: c })} /></div>
            <button className="btn" onClick={salvar}>Salvar</button>
            {draft.id && <button className="btn danger" onClick={() => { accounts.del(draft.id!); setDraft(null) }}>{Icon.trash()} Apagar conta</button>}
          </>
        )}
      </Sheet>
    </div>
  )
}
