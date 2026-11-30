import { parseHora } from './dates'
import type { EventItem, MealPlanItem, PerfilAlimentar, Recipe } from './types'

const NOME = { cafe: 'Café', almoco: 'Almoço', jantar: 'Jantar' } as const
const DUR = { cafe: 0.5, almoco: 1, jantar: 1 } as const

/** Refeições do cardápio viram blocos na agenda (só leitura; tocar leva pra receita). */
export function refeicoesDoDia(plan: MealPlanItem[], recipes: Recipe[], p: PerfilAlimentar, data: string): EventItem[] {
  if (!p.refeicoesNaAgenda) return []
  return plan
    .filter((m) => m.data === data && (m.recipe_id || m.texto))
    .map((m) => {
      const nome = recipes.find((r) => r.id === m.recipe_id)?.nome ?? m.texto ?? ''
      return {
        id: 'meal-' + m.id,
        data,
        inicio: parseHora(p.horarios?.[m.refeicao] ?? '') ?? { cafe: 8, almoco: 12.5, jantar: 19.5 }[m.refeicao],
        duracao: DUR[m.refeicao],
        titulo: `${NOME[m.refeicao]} · ${nome}`,
        categoria: 'pessoal' as const,
        tipo_treino: null,
        cor: null,
        nota: null,
        link: m.recipe_id ? `/comida/receitas/${m.recipe_id}` : '/comida'
      }
    })
}
