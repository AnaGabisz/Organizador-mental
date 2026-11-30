import { useState } from 'react'
import { Check, Icon, useToast } from '../../components/ui'
import { useCollection } from '../../lib/store'
import { newId } from '../../lib/db'
import { iso, weekDays } from '../../lib/dates'
import type { MealPlanItem, Recipe, ShoppingItem } from '../../lib/types'
import { ComidaHeader, fmtQ, usePerfil } from './shared'

const SECOES = ['Hortifruti', 'Açougue e peixaria', 'Mercearia', 'Laticínios e ovos', 'Outros'] as const
const KEYS: [string, string[]][] = [
  ['Açougue e peixaria', ['frango', 'carne', 'peixe', 'tilápia', 'salmão', 'patinho', 'linguiça', 'bacon']],
  ['Laticínios e ovos', ['queijo', 'requeijão', 'leite', 'iogurte', 'manteiga', 'creme de leite', 'ovo']],
  ['Hortifruti', ['brócolis', 'cenoura', 'abobrinha', 'alho', 'cebola', 'tomate', 'limão', 'pepino', 'salsinha', 'cheiro-verde', 'espinafre', 'mandioca', 'batata', 'alface', 'banana', 'maçã', 'coentro', 'berinjela', 'cogumelo']],
  ['Mercearia', ['arroz', 'feijão', 'grão-de-bico', 'lentilha', 'azeite', 'óleo', 'páprica', 'farinha', 'macarrão', 'aveia', 'granola', 'açúcar', 'molho']]
]
const IGNORAR = ['água', 'sal']
const secaoDe = (n: string) => KEYS.find(([, ks]) => ks.some((k) => n.toLowerCase().includes(k)))?.[0] ?? 'Outros'

export default function Mercado() {
  const items = useCollection<ShoppingItem>('shopping_items')
  const plan = useCollection<MealPlanItem>('meal_plan')
  const recipes = useCollection<Recipe>('recipes')
  const p = usePerfil()
  const toast = useToast()
  const [nome, setNome] = useState('')
  const [qtd, setQtd] = useState('')

  const semana = weekDays(new Date()).map(iso)
  const ids = Array.from(new Set(plan.items.filter((m) => semana.includes(m.data) && m.recipe_id).map((m) => m.recipe_id!)))
  const rs = ids.map((id) => recipes.items.find((r) => r.id === id)).filter(Boolean) as Recipe[]

  function gerar() {
    const pessoas = parseInt(p.pessoas, 10) || 1
    const soma = new Map<string, { n: string; u: string; q: number | null }>()
    rs.forEach((r) => r.ingredientes.forEach((x) => {
      if (!x.n || IGNORAR.includes(x.n.toLowerCase())) return
      const key = x.n.toLowerCase() + '|' + x.u
      const cur = soma.get(key)
      const q = x.q == null ? null : x.q * pessoas
      soma.set(key, { n: x.n, u: x.u, q: cur ? (cur.q == null || q == null ? null : cur.q + q) : q })
    }))
    const velhos = items.items.filter((i) => i.origem === 'cardapio').map((i) => i.id)
    items.delMany(velhos)
    items.addMany([...soma.values()].map((x) => ({ id: newId(), nome: x.n[0].toUpperCase() + x.n.slice(1), qtd: `${fmtQ(x.q)} ${x.u}`.trim(), secao: secaoDe(x.n), feito: false, origem: 'cardapio' as const })))
    toast.show(`${soma.size} itens a partir de ${rs.length} receitas`)
  }

  function addManual() {
    const n = nome.trim()
    if (!n) return
    items.add({ id: newId(), nome: n, qtd: qtd.trim(), secao: secaoDe(n), feito: false, origem: 'manual' })
    setNome('')
    setQtd('')
  }

  const faltam = items.items.filter((i) => !i.feito).length
  const marcados = items.items.filter((i) => i.feito).map((i) => i.id)

  return (
    <div className="page">
      <ComidaHeader sub="lista de mercado" />
      <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="between"><span className="lb">Esta semana</span><span className="muted" style={{ fontSize: 12 }}>{faltam} {faltam === 1 ? 'item faltando' : 'itens faltando'}</span></div>
        <span style={{ fontSize: 13, lineHeight: 1.45 }}>{rs.length ? `${rs.length} receitas no cardápio desta semana. Gere a lista e o app soma as quantidades pra ${p.pessoas} ${p.pessoas === '1' ? 'pessoa' : 'pessoas'}.` : 'Monte o cardápio da semana pra gerar a lista automaticamente.'}</span>
        <button className="btn" onClick={gerar} disabled={!rs.length}>{items.items.some((i) => i.origem === 'cardapio') ? 'Atualizar a partir do cardápio' : 'Gerar lista do cardápio'}</button>
      </div>

      <form className="card" style={{ padding: 8, display: 'flex', gap: 6 }} onSubmit={(e) => { e.preventDefault(); addManual() }}>
        <input className="inline-input" style={{ padding: '0 8px', fontSize: 14 }} placeholder="Adicionar item" value={nome} onChange={(e) => setNome(e.target.value)} aria-label="Item" />
        <input className="inline-input" style={{ width: 80, flex: 'none', fontSize: 14 }} placeholder="qtd" value={qtd} onChange={(e) => setQtd(e.target.value)} aria-label="Quantidade" />
        <button className="icon-btn acc" aria-label="Adicionar item" disabled={!nome.trim()}>{Icon.plus()}</button>
      </form>

      {SECOES.map((s) => {
        const list = items.items.filter((i) => i.secao === s)
        if (!list.length) return null
        return (
          <div key={s} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="lb">{s}</div>
            <div className="card" style={{ padding: '2px 14px' }}>
              <div className="list">
                {list.map((i) => (
                  <div key={i.id} className="row" style={{ minHeight: 48 }}>
                    <Check square on={i.feito} label={`Marcar ${i.nome}`} onToggle={() => items.patch(i.id, { feito: !i.feito })} />
                    <span className={i.feito ? 'done-text' : ''} style={{ flex: 1, fontSize: 14 }}>{i.nome}</span>
                    <input className="inline-input muted" style={{ width: 84, flex: 'none', textAlign: 'right', fontSize: 12.5 }} value={i.qtd} aria-label={`Quantidade de ${i.nome}`} onChange={(e) => items.patch(i.id, { qtd: e.target.value })} />
                    <button className="icon-btn" style={{ width: 34, height: 34, border: 0 }} aria-label={`Apagar ${i.nome}`} onClick={() => items.del(i.id)}>{Icon.trash()}</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )
      })}
      {items.loaded && items.items.length === 0 && <div className="empty">Lista vazia.</div>}
      {marcados.length > 0 && <button className="btn ghost sm" style={{ alignSelf: 'center' }} onClick={() => items.delMany(marcados)}>Limpar {marcados.length} {marcados.length === 1 ? 'item comprado' : 'itens comprados'}</button>}
      {toast.node}
    </div>
  )
}
