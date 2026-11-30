import { useState } from 'react'
import { Icon, Sheet, useToast } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { MESES, todayIso } from '../../lib/dates'
import { CATALOGO, luminance } from '../../lib/themes'

const CLARAS = CATALOGO.filter((c) => luminance(c) > 0.62).slice(0, 18)
import type { CreditCard, Goal, Transaction } from '../../lib/types'
import { CORES_BANCO, ColorPicker, FinHeader, brl, brl0, doMes, parseValor } from './shared'

type CardDraft = { id: string | null; nome: string; cor: string; limite: string; fechamento: string; vencimento: string }
type GoalDraft = { id: string | null; nome: string; meta: string; cor: string; mov: string }

export default function Cartoes() {
  const cards = useCollection<CreditCard>('cards')
  const goals = useCollection<Goal>('goals')
  const ts = useCollection<Transaction>('transactions')
  const toast = useToast()
  const hoje = todayIso()
  const mes = hoje.slice(0, 7)
  const dia = Number(hoje.slice(8))
  const [cd, setCd] = useState<CardDraft | null>(null)
  const [gd, setGd] = useState<GoalDraft | null>(null)
  const guardado = goals.items.reduce((s, g) => s + g.guardado, 0)

  function salvarCartao() {
    if (!cd) return
    const row = { nome: cd.nome.trim() || 'Cartão', cor: cd.cor, limite: parseValor(cd.limite), fechamento: Math.min(31, Number(cd.fechamento) || 1), vencimento: Math.min(31, Number(cd.vencimento) || 10) }
    if (cd.id) cards.patch(cd.id, row)
    else cards.add({ id: newId(), ...row })
    setCd(null)
  }

  function salvarMeta() {
    if (!gd) return
    const row = { nome: gd.nome.trim() || 'Caixinha', meta: parseValor(gd.meta), cor: gd.cor }
    if (gd.id) goals.patch(gd.id, row)
    else goals.add({ id: newId(), ...row, guardado: 0 })
    setGd(null)
  }

  function mover(sinal: 1 | -1) {
    if (!gd?.id) return
    const g = goals.items.find((x) => x.id === gd.id)
    const v = parseValor(gd.mov)
    if (!g || !v) return
    goals.patch(g.id, { guardado: Math.max(0, Math.round((g.guardado + sinal * v) * 100) / 100) })
    setGd({ ...gd, mov: '' })
    toast.show(sinal > 0 ? `${brl(v)} guardados em ${g.nome}` : `${brl(v)} retirados de ${g.nome}`)
  }

  const gAtual = gd?.id ? goals.items.find((x) => x.id === gd.id) : undefined

  return (
    <div className="page">
      <FinHeader sub="faturas e caixinhas" />
      <div className="split">
        <div>
          <div className="between"><h2 className="h2">Faturas de {MESES[new Date().getMonth()]}</h2><button className="btn ghost sm" onClick={() => setCd({ id: null, nome: '', cor: CORES_BANCO[0], limite: '', fechamento: '5', vencimento: '12' })}>{Icon.plus()} Cartão</button></div>
          {cards.items.length === 0 && <div className="card pad muted" style={{ fontSize: 13 }}>Cadastre seus cartões de crédito. As despesas lançadas no crédito somam na fatura do mês.</div>}
          {cards.items.map((c) => {
            const itens = doMes(ts.items, mes).filter((t) => t.cartao_id === c.id && t.tipo === 'despesa')
            const fatura = itens.reduce((s, t) => s + t.valor, 0)
            const paga = itens.length > 0 && itens.every((t) => t.pago)
            const status = itens.length === 0 ? { t: 'Sem gastos', bg: 'var(--soft)', fg: 'var(--mut)' } : paga ? { t: 'Paga', bg: 'var(--ok-bg)', fg: 'var(--ok)' } : dia > c.vencimento ? { t: 'Vencida', bg: 'var(--bad-bg)', fg: 'var(--bad)' } : { t: 'A vencer', bg: 'var(--warn-bg)', fg: 'var(--warn)' }
            return (
              <div key={c.id} className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="between">
                  <button type="button" className="row" style={{ background: 'none', border: 0, padding: 0, fontSize: 14, fontWeight: 700, gap: 8 }} onClick={() => setCd({ id: c.id, nome: c.nome, cor: c.cor, limite: String(c.limite), fechamento: String(c.fechamento), vencimento: String(c.vencimento) })}>
                    <span style={{ width: 12, height: 12, borderRadius: 4, background: c.cor }} />{c.nome}
                  </button>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 10, background: status.bg, color: status.fg }}>{status.t}</span>
                </div>
                <b style={{ fontSize: 28 }}>{brl(fatura)}</b>
                {c.limite > 0 && <div style={{ height: 8, borderRadius: 4, background: 'var(--soft)', overflow: 'hidden' }}><div style={{ height: 8, width: `${Math.min(100, (fatura / c.limite) * 100)}%`, background: c.cor }} /></div>}
                <div className="between muted" style={{ fontSize: 12 }}><span>{c.limite > 0 ? `Limite ${brl0(c.limite)}` : 'Sem limite cadastrado'}</span><span>Fecha dia {c.fechamento} · vence dia {c.vencimento}</span></div>
                {itens.length > 0 && !paga && <button className="btn soft sm" onClick={() => { itens.forEach((t) => ts.patch(t.id, { pago: true })); toast.show(`Fatura do ${c.nome} marcada como paga`) }}>Marcar fatura como paga</button>}
              </div>
            )
          })}
        </div>

        <div>
          <div className="between"><h2 className="h2">Caixinhas</h2><span className="muted" style={{ fontSize: 12 }}>{brl0(guardado)} guardados</span></div>
          <div className="cols2">
            {goals.items.map((g) => {
              const p = g.meta > 0 ? Math.min(1, g.guardado / g.meta) : 0
              return (
                <button key={g.id} type="button" onClick={() => setGd({ id: g.id, nome: g.nome, meta: String(g.meta), cor: g.cor, mov: '' })}
                  style={{ textAlign: 'left', borderRadius: 18, padding: 14, background: g.cor, border: 0, display: 'flex', flexDirection: 'column', gap: 6, color: 'var(--ink)' }}>
                  <b style={{ fontSize: 14 }}>{g.nome}</b>
                  <span style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,.7)', overflow: 'hidden' }}><span style={{ display: 'block', height: 6, width: `${p * 100}%`, background: 'var(--ink)' }} /></span>
                  <span style={{ fontSize: 12 }}>{brl0(g.guardado)}{g.meta ? ` de ${brl0(g.meta)}` : ''}</span>
                </button>
              )
            })}
          </div>
          <button className="btn dashed" onClick={() => setGd({ id: null, nome: '', meta: '', cor: CLARAS[0], mov: '' })}>{Icon.plus()} Nova caixinha</button>
        </div>
      </div>

      <Sheet open={!!cd} onClose={() => setCd(null)} title={cd?.id ? 'Editar cartão' : 'Novo cartão'}>
        {cd && (
          <>
            <label className="field">Nome<input className="input" autoFocus={!cd.id} value={cd.nome} placeholder="Ex.: Nubank" onChange={(e) => setCd({ ...cd, nome: e.target.value })} /></label>
            <div className="cols3">
              <label className="field">Limite<input className="input" inputMode="decimal" value={cd.limite} placeholder="0" onChange={(e) => setCd({ ...cd, limite: e.target.value })} /></label>
              <label className="field">Fecha dia<input className="input" inputMode="numeric" value={cd.fechamento} onChange={(e) => setCd({ ...cd, fechamento: e.target.value.replace(/\D/g, '') })} /></label>
              <label className="field">Vence dia<input className="input" inputMode="numeric" value={cd.vencimento} onChange={(e) => setCd({ ...cd, vencimento: e.target.value.replace(/\D/g, '') })} /></label>
            </div>
            <div className="field">Cor<ColorPicker value={cd.cor} onChange={(c) => setCd({ ...cd, cor: c })} /></div>
            <button className="btn" onClick={salvarCartao}>Salvar</button>
            {cd.id && <button className="btn danger" onClick={() => { cards.del(cd.id!); setCd(null) }}>{Icon.trash()} Apagar cartão</button>}
          </>
        )}
      </Sheet>

      <Sheet open={!!gd} onClose={() => setGd(null)} title={gd?.id ? gd.nome || 'Caixinha' : 'Nova caixinha'}>
        {gd && (
          <>
            {gAtual && (
              <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span className="muted" style={{ fontSize: 12.5 }}>Guardado: <b style={{ color: 'var(--ink)' }}>{brl(gAtual.guardado)}</b></span>
                <input className="input" inputMode="decimal" placeholder="Valor" value={gd.mov} onChange={(e) => setGd({ ...gd, mov: e.target.value })} aria-label="Valor" />
                <div className="cols2">
                  <button className="btn" onClick={() => mover(1)} disabled={!parseValor(gd.mov)}>Guardar</button>
                  <button className="btn ghost" onClick={() => mover(-1)} disabled={!parseValor(gd.mov)}>Retirar</button>
                </div>
              </div>
            )}
            <label className="field">Nome<input className="input" autoFocus={!gd.id} value={gd.nome} placeholder="Ex.: Viagem" onChange={(e) => setGd({ ...gd, nome: e.target.value })} /></label>
            <label className="field">Meta (R$, opcional)<input className="input" inputMode="decimal" value={gd.meta} onChange={(e) => setGd({ ...gd, meta: e.target.value })} /></label>
            <div className="field">Cor<ColorPicker value={gd.cor} cores={CLARAS} onChange={(c) => setGd({ ...gd, cor: c })} /></div>
            <button className="btn" onClick={salvarMeta}>Salvar</button>
            {gd.id && <button className="btn danger" onClick={() => { goals.del(gd.id!); setGd(null) }}>{Icon.trash()} Apagar caixinha</button>}
          </>
        )}
      </Sheet>
      {toast.node}
    </div>
  )
}
