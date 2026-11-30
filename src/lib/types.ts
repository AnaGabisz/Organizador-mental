export type Categoria = 'trabalho' | 'treino' | 'faculdade' | 'pessoal'

export type EventItem = {
  id: string
  /** só pra itens que vêm de outros módulos (refeições): pra onde levar ao tocar */
  link?: string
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
  refeicoesNaAgenda: boolean
  horarios: { cafe: string; almoco: string; jantar: string }
}

export type Profile = {
  id: string
  nome: string
  tema: number
  perfil_alimentar: PerfilAlimentar | null
  prefs?: Prefs | null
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
  macros: false,
  refeicoesNaAgenda: true,
  horarios: { cafe: '08:00', almoco: '12:30', jantar: '19:30' }
}

export type TableName =
  | 'events' | 'recipes' | 'meal_plan' | 'shopping_items' | 'tasks'
  | 'workout_templates' | 'workout_sessions' | 'activities'
  | 'work_areas' | 'work_items'
  | 'accounts' | 'transactions' | 'budgets' | 'cards' | 'goals'
  | 'push_subscriptions'

// ---------- Treino ----------
export type Exercicio = { nome: string; series: number; reps: string; descanso: string; nota: string }
export type WorkoutTemplate = { id: string; nome: string; foco: string; ordem: number; aquecimento: string; exercicios: Exercicio[] }
export type SetLog = { kg: number | null; reps: number | null; feito: boolean }
export type WorkoutSession = { id: string; data: string; template_id: string; sets: Record<string, SetLog[]>; concluido: boolean }
export type Activity = { id: string; data: string; tipo: string; minutos: number; nota: string | null }

// ---------- Estudos e trabalho ----------
export type Frente = 'faculdade' | 'trabalho'
export type WorkArea = { id: string; tipo: Frente; nome: string }
export type WorkItem = { id: string; tipo: Frente; area_id: string | null; titulo: string; prazo: string | null; feito: boolean; prioridade: boolean; nota: string | null }

// ---------- Finanças ----------
export type Account = { id: string; nome: string; cor: string; saldo_inicial: number }
export type Transaction = { id: string; data: string; tipo: 'entrada' | 'despesa'; valor: number; descricao: string; categoria: string; conta_id: string | null; cartao_id: string | null; pago: boolean }
export type Budget = { id: string; categoria: string; limite: number }
export type CreditCard = { id: string; nome: string; cor: string; limite: number; fechamento: number; vencimento: number }
export type Goal = { id: string; nome: string; meta: number; guardado: number; cor: string }

export type NotifPrefs = { ativo: boolean; antecedencia: number; categorias: string[] }
export const NOTIF_PADRAO: NotifPrefs = { ativo: true, antecedencia: 15, categorias: ['trabalho', 'treino', 'faculdade', 'pessoal', 'refeicoes'] }
export type Prefs = { metaTreinos?: number; notif?: NotifPrefs; fuso?: string }
