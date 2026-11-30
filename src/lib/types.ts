export type Categoria = 'trabalho' | 'treino' | 'faculdade' | 'pessoal'

export type EventItem = {
  id: string
  data: string // AAAA-MM-DD
  inicio: number // horas, ex.: 10.5 = 10h30
  duracao: number // horas
  titulo: string
  categoria: Categoria
  tipo_treino: string | null
  cor: string | null
  nota: string | null
}

export type Ingrediente = { q: number | null; u: string; n: string }

export type Recipe = {
  id: string
  nome: string
  tempo: number // minutos
  rende: number
  equip: string
  carne: boolean
  alergenos: string[]
  ingredientes: Ingrediente[]
  passos: string[]
  macros: { kcal: number; p: number; c: number; g: number } | null
}

export type Refeicao = 'cafe' | 'almoco' | 'jantar'

export type MealPlanItem = {
  id: string
  data: string
  refeicao: Refeicao
  recipe_id: string | null
  texto: string | null
}

export type ShoppingItem = {
  id: string
  nome: string
  qtd: string
  secao: string
  feito: boolean
  origem: 'manual' | 'cardapio'
}

export type Task = {
  id: string
  titulo: string
  feito: boolean
  prioridade: boolean
  data: string
}

export type PerfilAlimentar = {
  objetivo: string
  pessoas: string
  dia: string
  tempo: string
  nivel: string
  equip: string[]
  dieta: string
  alergias: string[]
  naogosto: string[]
  orcamento: string
  tmax: string
  macros: boolean
}

export type Profile = {
  id: string
  nome: string
  tema: number
  perfil_alimentar: PerfilAlimentar | null
}

export const PERFIL_PADRAO: PerfilAlimentar = {
  objetivo: 'Saúde geral',
  pessoas: '1',
  dia: 'Dom',
  tempo: '2h',
  nivel: 'Intermediário',
  equip: ['Forno'],
  dieta: 'Sem restrição',
  alergias: [],
  naogosto: [],
  orcamento: 'Moderado',
  tmax: '30 min',
  macros: false
}

export type TableName = 'events' | 'recipes' | 'meal_plan' | 'shopping_items' | 'tasks'
