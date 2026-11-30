import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Icon, Sheet, useToast } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { MESES, fromIso, todayIso } from '../../lib/dates'
import type { Account, CreditCard, Transaction } from '../../lib/types'
import { CATS_DESPESA, CATS_ENTRADA, FinHeader, brl, doMes, parseValor } from './shared'

type Modo = 'unica' | 'fixa' | 'parcelada'
type Draft = { id: string | null; tipo: 'entrada' | 'despesa'; valor: string; descricao: string; data: string; categoria: string; conta_id: string | null; cartao_id: string | null; pago: boolean; modo: Modo; vezes: number }

function addMonths(data: string, n: number) {
  const d = fromIso(data)
  const x = new Date(d.getFullYear(), d.getMonth() + n, 1)
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()
  x.setDate(Math.min(d.getDate(), last))
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export default function Transacoes() {
  const ts = useCollection<Transaction>('transactions')
  const accounts = useCollection<Account>('accounts')
  const cards = useCollection<CreditCard>('cards')
  const [qs, setQs] = useSearchParams()
  const toast = useToast()
  const hoje = todayIso()
  const [mes, setMes] = useState(hoje.slice(0, 7))
  const [tab, setTab] = useState<'despesa' | 'entrada'>('despesa')
  const [draft, setDraft] = useState<Draft | null>(null)

  const blank = (tipo: 'entrada' | 'despesa'): Draft => ({ id: null, tipo, valor: '', descricao: '', data: mes === hoje.slice(0, 7) ? hoje : `${mes}-01`, categoria: tipo === 'despesa' ? 'Mercado' : 'Salário', conta_id: accounts.items[0]?.id ?? null, cartao_id: null, pago: tipo === 'entrada' ? false : true, modo: 'unica', vezes: 3 })

  useEffect(() => {
    const n = qs.get('novo')
    if (n === 'entrada' || n === 'despesa') { setTab(n); setDraft(blank(n)); setQs({}, { replace: true }) }
  }, [qs, accounts.loaded]) // eslint-disable-line

  const [y, m] = mes.split('-').map(Number)
  const shiftMes = (n: number) => { const d = new Date(y, m - 1 + n, 1); setMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`) }
  const lista = doMes(ts.items, mes).filter((t) => t.tipo === tab).sort((a, b) => (a.data < b.data ? 1 : -1))
  const soma = lista.reduce((s, t) => s + t.valor, 0)
  const pagoSoma = lista.filter((t) => t.pago).reduce((s, t) => s + t.valor, 0)
  const nomeOrigem = (t: Transaction) => (t.cartao_id ? `crédito ${cards.items.find((c) => c.id === t.cartao_id)?.nome ?? ''}` : accounts.items.find((a) => a.id === t.conta_id)?.nome) ?? ''

  function salvar() {
    if (!draft) return
    const valor = parseValor(draft.valor)
    if (!valor) return
    const base = { tipo: draft.tipo, descricao: draft.descricao.trim() || draft.categoria, categoria: draft.categoria, conta_id: draft.cartao_id ? null : draft.conta_id, cartao_id: draft.cartao_id, pago: draft.pago }
    if (draft.id) { ts.patch(draft.id, { ...base, valor, data: draft.data }); setDraft(null); return }
    if (draft.modo === 'unica') ts.add({ id: newId(), ...base, valor, data: draft.data })
    else {
      const n = draft.vezes
      const v = draft.modo === 'parcelada' ? Math.round((valor / n) * 100) / 100 : valor
      ts.addMany(Array.from({ length: n }, (_, i) => ({ id: newId(), ...base, valor: v, data: addMonths(draft.data, i), pago: i === 0 ? draft.pago : false, descricao: draft.modo === 'parcelada' ? `${base.descricao} (${i + 1}/${n})` : base.descricao })))
    }
    toast.show(draft.modo === 'unica' ? 'Salvo' : `Lançado em ${draft.vezes} meses`)
    setDraft(null)
  }

  const set = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d))
  const cats = draft?.tipo === 'entrada' ? CATS_ENTRADA : CATS_DESPESA

  return (
    <div className="page">
      <FinHeader sub="tudo que entra e sai" />
      <div className="between">
        <button className="icon-btn" aria-label="Mês anterior" onClick={() => shiftMes(-1)}>{Icon.prev()}</button>
        <b style={{ fontSize: 17, textTransform: 'capitalize' }}>{MESES[m - 1]} {y}</b>
        <button className="icon-btn" aria-label="Próximo mês" onClick={() => shiftMes(1)}>{Icon.next()}</button>
      </div>
      <div className="seg" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <button className={tab === 'despesa' ? 'on' : ''} onClick={() => setTab('despesa')}>Despesas</button>
        <button className={tab === 'entrada' ? 'on' : ''} onClick={() => setTab('entrada')}>Entradas</button>
      </div>
      <div className="between muted" style={{ fontSize: 12.5 }}>
        <span>Total {brl(soma)}</span><span>{tab === 'despesa' ? 'pago' : 'recebido'} {brl(pagoSoma)}</span>
      </div>
      {lista.length === 0 ? <div className="empty">Nada lançado neste mês.</div> : (
        <div className="card" style={{ padding: '2px 14px' }}>
          <div className="list">
            {lista.map((t) => {
              const d = fromIso(t.data)
              return (
                <div key={t.id} className="row" style={{ minHeight: 62 }}>
                  <button type="button" style={{ flex: 1, minWidth: 0, background: 'none', border: 0, padding: 0, textAlign: 'left' }}
                    onClick={() => setDraft({ id: t.id, tipo: t.tipo, valor: String(t.valor).replace('.', ','), descricao: t.descricao, data: t.data, categoria: t.categoria, conta_id: t.conta_id, cartao_id: t.cartao_id, pago: t.pago, modo: 'unica', vezes: 1 })}>
                    <b style={{ fontSize: 14 }}>{t.descricao}</b>
                    <div className="muted" style={{ fontSize: 11.5 }}>{[t.categoria, nomeOrigem(t), `${d.getDate()}/${d.getMonth() + 1}`].filter(Boolean).join(' · ')}</div>
                  </button>
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                    <b style={{ fontSize: 14 }}>{brl(t.valor)}</b>
                    <button type="button" onClick={() => ts.patch(t.id, { pago: !t.pago })} style={{ minHeight: 26, padding: '0 10px', border: 0, borderRadius: 13, fontSize: 11, fontWeight: 700, background: t.pago ? 'var(--ok-bg)' : 'var(--bad-bg)', color: t.pago ? 'var(--ok)' : 'var(--bad)' }}>
                      {t.tipo === 'despesa' ? (t.pago ? 'Pago' : 'A pagar') : t.pago ? 'Recebido' : 'A receber'}
                    </button>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}
      <button className="btn fab" onClick={() => setDraft(blank(tab))}>{Icon.plus()} {tab === 'despesa' ? 'Despesa' : 'Entrada'}</button>

      <Sheet open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? 'Editar' : draft?.tipo === 'entrada' ? 'Nova entrada' : 'Nova despesa'}>
        {draft && (
          <>
            <label className="field">Valor (R$)<input className="input" autoFocus inputMode="decimal" placeholder="0,00" value={draft.valor} onChange={(e) => set({ valor: e.target.value })} style={{ fontSize: 24, fontWeight: 800, minHeight: 54 }} /></label>
            <div className="cols2">
              <label className="field">Descrição<input className="input" value={draft.descricao} placeholder="Ex.: Farmácia" onChange={(e) => set({ descricao: e.target.value })} /></label>
              <label className="field">Data<input className="input" type="date" value={draft.data} onChange={(e) => e.target.value && set({ data: e.target.value })} /></label>
            </div>
            <div className="field">Categoria<div className="chips">{cats.map((c) => <button key={c} type="button" className="chip" aria-pressed={draft.categoria === c} onClick={() => set({ categoria: c })}>{c}</button>)}</div></div>
            <div className="field">{draft.tipo === 'despesa' ? 'Pago com' : 'Entra em'}
              <div className="chips">
                {accounts.items.map((a) => <button key={a.id} type="button" className="chip" aria-pressed={!draft.cartao_id && draft.conta_id === a.id} onClick={() => set({ conta_id: a.id, cartao_id: null })}><span className="dot" style={{ background: a.cor }} />{a.nome}</button>)}
                {draft.tipo === 'despesa' && cards.items.map((c) => <button key={c.id} type="button" className="chip" aria-pressed={draft.cartao_id === c.id} onClick={() => set({ cartao_id: c.id })}><span className="dot" style={{ background: c.cor }} />Crédito {c.nome}</button>)}
                {accounts.items.length === 0 && <span style={{ fontWeight: 500 }}>Cadastre uma conta na Visão geral pra escolher aqui.</span>}
              </div>
            </div>
            <div className="field">Status<div className="chips">
              <button type="button" className="chip" aria-pressed={draft.pago} onClick={() => set({ pago: true })}>{draft.tipo === 'despesa' ? 'Pago' : 'Recebido'}</button>
              <button type="button" className="chip" aria-pressed={!draft.pago} onClick={() => set({ pago: false })}>{draft.tipo === 'despesa' ? 'A pagar' : 'A receber'}</button>
            </div></div>
            {!draft.id && (
              <div className="field">Lançamento
                <div className="chips">
                  {([['unica', 'Única'], ['fixa', 'Fixa (repete todo mês)'], ['parcelada', 'Parcelada']] as [Modo, string][]).map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={draft.modo === k} onClick={() => set({ modo: k })}>{l}</button>)}
                </div>
                {draft.modo !== 'unica' && (
                  <div className="chips" style={{ marginTop: 6 }}>
                    {[2, 3, 6, 10, 12].map((n) => <button key={n} type="button" className="chip" aria-pressed={draft.vezes === n} onClick={() => set({ vezes: n })}>{draft.modo === 'parcelada' ? `${n}x` : `${n} meses`}</button>)}
                  </div>
                )}
                {draft.modo === 'parcelada' && parseValor(draft.valor) > 0 && <span style={{ fontWeight: 500 }}>{draft.vezes}x de {brl(parseValor(draft.valor) / draft.vezes)}</span>}
              </div>
            )}
            <button className="btn" onClick={salvar} disabled={!parseValor(draft.valor)}>Salvar</button>
            {draft.id && <button className="btn danger" onClick={() => { const old = ts.items.find((t) => t.id === draft.id); ts.del(draft.id!); setDraft(null); if (old) toast.show('Apagado', <button onClick={() => ts.add(old)}>Desfazer</button>) }}>{Icon.trash()} Apagar</button>}
          </>
        )}
      </Sheet>
      {toast.node}
    </div>
  )
}
