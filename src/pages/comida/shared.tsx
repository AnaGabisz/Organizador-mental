import { Link } from 'react-router-dom'
import { Icon, Tabs } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { PERFIL_PADRAO, type PerfilAlimentar, type Recipe } from '../../lib/types'

export const TINTS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)']
export const tintFor = (id: string) => TINTS[[...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 4]

export function usePerfil(): PerfilAlimentar {
  const { profile } = useAuth()
  return { ...PERFIL_PADRAO, ...(profile?.perfil_alimentar ?? {}) }
}

/** Motivos pelos quais uma receita não serve pro perfil (vazio = pode aparecer). */
export function bloqueios(r: Recipe, p: PerfilAlimentar): string[] {
  const why: string[] = []
  r.alergenos.forEach((a) => p.alergias.includes(a) && why.push(a.toLowerCase()))
  p.naogosto.forEach((d) => {
    if (r.ingredientes.some((x) => x.n.toLowerCase().includes(d.toLowerCase()))) why.push(d.toLowerCase())
  })
  if (r.carne && ['Vegetariana', 'Vegana', 'Pescetariana'].includes(p.dieta)) why.push('carne')
  if (p.dieta === 'Vegana' && r.alergenos.some((a) => a === 'Ovo' || a === 'Lactose')) why.push('origem animal')
  if (p.dieta === 'Sem glúten' && r.alergenos.includes('Glúten')) why.push('glúten')
  return Array.from(new Set(why))
}

/** 0.5 -> ½, 600 -> 600, 1.75 -> 1¾ */
export function fmtQ(q: number | null) {
  if (q == null || Number.isNaN(q)) return ''
  if (q >= 20) return String(Math.round(q / 10) * 10)
  const r = Math.round(q * 4) / 4
  const w = Math.floor(r)
  const f = r - w
  const fr = f === 0.25 ? '¼' : f === 0.5 ? '½' : f === 0.75 ? '¾' : ''
  return (w ? String(w) : fr ? '' : '0') + fr
}

const PROTEINAS: [string, string[]][] = [
  ['frango', ['frango']],
  ['carne', ['carne', 'patinho', 'acém', 'músculo']],
  ['peixe', ['peixe', 'tilápia', 'salmão', 'atum', 'sardinha']],
  ['ovo', ['ovo']],
  ['grão', ['grão-de-bico', 'feijão', 'lentilha', 'tofu']]
]
export function proteinaDe(r: Recipe): string | null {
  for (const [nome, keys] of PROTEINAS) if (r.ingredientes.some((i) => keys.some((k) => i.n.toLowerCase().includes(k)))) return nome
  return null
}

export function ComidaHeader({ sub }: { sub: string }) {
  return (
    <>
      <div className="between" style={{ alignItems: 'flex-end' }}>
        <div>
          <div className="sub">{sub}</div>
          <h1 className="h1">Alimentação</h1>
        </div>
        <Link to="/comida/perfil" className="btn ghost sm">{Icon.user()} Meu perfil</Link>
      </div>
      <Tabs items={[['/comida', 'Cardápio'], ['/comida/receitas', 'Receitas'], ['/comida/preparo', 'Preparo'], ['/comida/mercado', 'Mercado']]} />
    </>
  )
}
