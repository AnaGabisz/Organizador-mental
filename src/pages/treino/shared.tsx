import type { ReactNode } from 'react'
import { Tabs } from '../../components/ui'
import { newId } from '../../lib/db'
import type { Exercicio, WorkoutTemplate } from '../../lib/types'

export const TIPOS_ATIVIDADE = ['Pilates', 'Yoga', 'Corrida', 'Caminhada', 'Bike', 'Esteira', 'Elíptico', 'Natação', 'Luta', 'Funcional', 'Dança', 'Outro']

export function TreinoHeader({ sub, right }: { sub: string; right?: ReactNode }) {
  return (
    <>
      <div className="between" style={{ alignItems: 'flex-end' }}>
        <div>
          <div className="sub">{sub}</div>
          <h1 className="h1">Treino</h1>
        </div>
        {right}
      </div>
      <Tabs items={[['/treino', 'Treino'], ['/treino/atividades', 'Atividades'], ['/treino/evolucao', 'Evolução']]} />
    </>
  )
}

const ex = (nome: string, series: number, reps: string, descanso: string, nota = ''): Exercicio => ({ nome, series, reps, descanso, nota })

export function divisaoSugerida(): WorkoutTemplate[] {
  return [
    { id: newId(), ordem: 0, nome: 'A', foco: 'Quad + glúteo', aquecimento: '10 agachamentos livres e 1 série leve do primeiro exercício.', exercicios: [ex('Agachamento livre', 4, '8–10', '2 min', 'Desce até a paralela.'), ex('Leg press', 4, '12', '90 s'), ex('Cadeira extensora', 3, '12', '60 s', 'Segura 1 s no topo.'), ex('Panturrilha', 4, '15', '60 s')] },
    { id: newId(), ordem: 1, nome: 'B', foco: 'Costas + bíceps', aquecimento: '10 rotações de tronco e 1 série leve do primeiro exercício.', exercicios: [ex('Puxada frontal', 3, '8–10', '2 min', 'Cotovelos em direção ao quadril.'), ex('Remada curvada', 3, '8–10', '2 min'), ex('Remada baixa', 3, '10–12', '90 s'), ex('Rosca direta', 3, '10', '90 s', 'Cotovelos fixos, sem balanço.')] },
    { id: newId(), ordem: 2, nome: 'C', foco: 'Posterior + glúteo', aquecimento: '10 elevações pélvicas sem carga.', exercicios: [ex('Stiff', 4, '10', '2 min', 'Coluna neutra.'), ex('Cadeira flexora', 3, '12', '90 s'), ex('Elevação pélvica', 4, '10', '90 s', 'Segura 2 s em cima.'), ex('Abdução', 3, '15', '60 s')] },
    { id: newId(), ordem: 3, nome: 'D', foco: 'Ombro + tríceps', aquecimento: 'Rotação de ombros com elástico, 2 × 15.', exercicios: [ex('Desenvolvimento', 3, '10', '2 min'), ex('Elevação lateral', 3, '12', '60 s', 'Sobe até a linha do ombro.'), ex('Tríceps na polia', 3, '12', '60 s'), ex('Tríceps francês', 3, '10', '60 s')] }
  ]
}

export const blankExercicio = (): Exercicio => ex('', 3, '10', '60 s')
