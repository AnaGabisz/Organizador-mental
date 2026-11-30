import { newId } from './db'
import type { Recipe } from './types'

/** Receitas iniciais que toda conta nova recebe (a pessoa pode editar ou apagar). */
export function receitasIniciais(): Recipe[] {
  const r = (x: Omit<Recipe, 'id'>): Recipe => ({ id: newId(), ...x })
  return [
    r({
      nome: 'Frango com legumes assados', tempo: 35, rende: 4, equip: 'Forno', carne: true, alergenos: [],
      ingredientes: [
        { q: 600, u: 'g', n: 'peito de frango' }, { q: 1, u: 'maço', n: 'brócolis' }, { q: 2, u: 'un', n: 'cenoura' },
        { q: 1, u: 'un', n: 'abobrinha' }, { q: 3, u: 'dentes', n: 'alho' }, { q: 2, u: 'colh.', n: 'azeite' },
        { q: 1, u: 'colh. chá', n: 'páprica' }, { q: 1, u: 'un', n: 'limão' }
      ],
      passos: ['Aqueça o forno a 200 °C.', 'Corte o frango em cubos e tempere com alho, páprica, limão e azeite.', 'Corte os legumes em pedaços parecidos e espalhe na assadeira com o frango.', 'Asse por 25 min, mexendo na metade.'],
      macros: { kcal: 380, p: 38, c: 18, g: 16 }
    }),
    r({
      nome: 'Carne moída com abobrinha', tempo: 25, rende: 4, equip: 'Fogão', carne: true, alergenos: [],
      ingredientes: [
        { q: 500, u: 'g', n: 'carne moída' }, { q: 2, u: 'un', n: 'abobrinha' }, { q: 1, u: 'un', n: 'cebola' },
        { q: 2, u: 'un', n: 'tomate' }, { q: 2, u: 'dentes', n: 'alho' }, { q: 1, u: 'maço', n: 'cheiro-verde' }
      ],
      passos: ['Refogue a cebola e o alho.', 'Junte a carne e doure bem.', 'Acrescente o tomate e a abobrinha em cubos e cozinhe por 10 min.', 'Finalize com cheiro-verde.'],
      macros: { kcal: 340, p: 32, c: 10, g: 19 }
    }),
    r({
      nome: 'Salada de grão-de-bico', tempo: 15, rende: 4, equip: 'Sem fogo', carne: false, alergenos: [],
      ingredientes: [
        { q: 500, u: 'g', n: 'grão-de-bico cozido' }, { q: 2, u: 'un', n: 'tomate' }, { q: 1, u: 'un', n: 'pepino' },
        { q: 0.5, u: 'un', n: 'cebola roxa' }, { q: 1, u: 'maço', n: 'salsinha' }, { q: 1, u: 'un', n: 'limão' }, { q: 3, u: 'colh.', n: 'azeite' }
      ],
      passos: ['Pique tomate, pepino, cebola e salsinha.', 'Misture com o grão-de-bico.', 'Tempere com limão, azeite e sal.'],
      macros: { kcal: 310, p: 12, c: 36, g: 13 }
    }),
    r({
      nome: 'Escondidinho de frango', tempo: 45, rende: 4, equip: 'Forno', carne: true, alergenos: ['Lactose'],
      ingredientes: [
        { q: 800, u: 'g', n: 'mandioca' }, { q: 400, u: 'g', n: 'frango desfiado' }, { q: 150, u: 'g', n: 'requeijão' },
        { q: 1, u: 'un', n: 'cebola' }, { q: 2, u: 'dentes', n: 'alho' }, { q: 50, u: 'g', n: 'queijo ralado' }
      ],
      passos: ['Cozinhe a mandioca e amasse com o requeijão.', 'Refogue cebola e alho e junte o frango.', 'Monte em camadas e cubra com queijo.', 'Gratine por 15 min.'],
      macros: { kcal: 450, p: 30, c: 48, g: 15 }
    }),
    r({
      nome: 'Omelete de forno com espinafre', tempo: 25, rende: 4, equip: 'Forno', carne: false, alergenos: ['Ovo', 'Lactose'],
      ingredientes: [
        { q: 8, u: 'un', n: 'ovos' }, { q: 1, u: 'maço', n: 'espinafre' }, { q: 1, u: 'un', n: 'tomate' },
        { q: 80, u: 'g', n: 'queijo' }, { q: 0.5, u: 'un', n: 'cebola' }
      ],
      passos: ['Bata os ovos com sal.', 'Junte espinafre, tomate, cebola e queijo.', 'Asse em forma untada por 20 min a 180 °C.'],
      macros: { kcal: 260, p: 19, c: 5, g: 18 }
    }),
    r({
      nome: 'Arroz integral', tempo: 30, rende: 4, equip: 'Fogão', carne: false, alergenos: [],
      ingredientes: [{ q: 2, u: 'xíc.', n: 'arroz integral' }, { q: 5, u: 'xíc.', n: 'água' }, { q: 2, u: 'dentes', n: 'alho' }, { q: 1, u: 'colh.', n: 'azeite' }],
      passos: ['Refogue o alho no azeite.', 'Junte o arroz e a água fervente.', 'Cozinhe em fogo baixo, tampado, por 25 min.'],
      macros: { kcal: 220, p: 5, c: 45, g: 3 }
    })
  ]
}
