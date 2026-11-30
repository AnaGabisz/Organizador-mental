import { Tabs } from '../../components/ui'
import { newId } from '../../lib/db'
import type { Budget, Transaction } from '../../lib/types'

export const CORES_BANCO = ['#8A05BE', '#FF7A00', '#EC7000', '#CC092F', '#EC0000', '#005CA9', '#FAE128', '#242424', '#21C25E', '#00B1EA', '#7DC98F', '#A59383']
export const CATS_DESPESA = ['Moradia', 'Mercado', 'Transporte', 'Lazer', 'Delivery', 'Assinaturas', 'Saúde', 'Educação', 'Compras', 'Outros']
export const CATS_ENTRADA = ['Salário', 'Freelance', 'Reembolso', 'Rendimentos', 'Outros']

export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const brl0 = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

/** "1.234,56" | "1234.56" | "50" -> número */
export function parseValor(s: string): number {
  const t = s.replace(/[^\d.,-]/g, '')
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  const n = Number(norm)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0
}

export const mesDe = (data: string) => data.slice(0, 7)
export const doMes = (ts: Transaction[], mes: string) => ts.filter((t) => mesDe(t.data) === mes)

export function orcamentoSugerido(): Budget[] {
  return [['Moradia', 1500], ['Mercado', 600], ['Transporte', 200], ['Lazer', 200], ['Delivery', 100], ['Assinaturas', 80], ['Saúde', 150]].map(([c, l]) => ({ id: newId(), categoria: c as string, limite: l as number }))
}

export function FinHeader({ sub }: { sub: string }) {
  return (
    <>
      <div>
        <div className="sub">{sub}</div>
        <h1 className="h1">Finanças</h1>
      </div>
      <Tabs items={[['/financas', 'Visão geral'], ['/financas/transacoes', 'Transações'], ['/financas/orcamento', 'Orçamento'], ['/financas/cartoes', 'Cartões']]} />
    </>
  )
}

export function ColorPicker({ value, onChange, cores = CORES_BANCO }: { value: string; onChange: (c: string) => void; cores?: string[] }) {
  return (
    <div className="chips" style={{ gap: 8 }}>
      {cores.map((c) => <button key={c} type="button" className="swatch" aria-pressed={value === c} aria-label={`Cor ${c}`} onClick={() => onChange(c)} style={{ background: c }} />)}
    </div>
  )
}
