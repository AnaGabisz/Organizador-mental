// Cada tema: fundo, texto, destaque (botões), tom suave, 4 cores claras (blocos) e 4 cores fortes (pontos/barras).
// Cores de significado (pago, atrasado, atenção) NÃO mudam com o tema — ficam em styles.css.
export type Theme = {
  nome: string
  vibe: string
  bg: string
  ink: string
  acc: string
  soft: string
  claras: [string, string, string, string]
  fortes: [string, string, string, string]
}

export const THEMES: Theme[] = [
  { nome: 'Matcha', vibe: 'Verde terroso e calmo', bg: '#F7F8F3', ink: '#25391A', acc: '#3D5526', soft: '#E8EFE2', claras: ['#DCE5CF', '#C6D3A0', '#EEF2E6', '#E8EFE2'], fortes: ['#25391A', '#5F7F3D', '#94AA6E', '#B6C77B'] },
  { nome: 'Cherry Latte', vibe: 'Cereja com café e leite', bg: '#FBF7F4', ink: '#4A1D18', acc: '#6D322A', soft: '#F5E6E2', claras: ['#F3D3CC', '#E2B8AD', '#EFE3D8', '#E9DCD2'], fortes: ['#6D322A', '#87564B', '#CFA195', '#A59383'] },
  { nome: 'Vibe Itália', vibe: 'Amarelo de sol e azul de céu', bg: '#FFFBEA', ink: '#1F3A63', acc: '#2F5D9A', soft: '#FFF2B2', claras: ['#FFE9A8', '#D4E4F5', '#FFF7D6', '#BFD6F0'], fortes: ['#1F3A63', '#7FA8D6', '#F2C14E', '#A8C6E7'] },
  { nome: 'Cherry Matcha', vibe: 'Vinho com matcha gelado', bg: '#F6F8EE', ink: '#3B0A16', acc: '#670626', soft: '#E6F0D6', claras: ['#D6E8BE', '#F2D3DB', '#EAF2DF', '#BAD797'], fortes: ['#670626', '#8FB06A', '#C98A9B', '#BAD797'] },
  { nome: 'Pastel Leafs', vibe: 'Folhas suaves e sálvia', bg: '#F5F6EF', ink: '#2E3B2A', acc: '#5E6E54', soft: '#E3EADF', claras: ['#D5E2CF', '#DADDBF', '#DDE4DE', '#C9D6C6'], fortes: ['#839176', '#9DADA1', '#B3B88B', '#BFD1B7'] },
  { nome: 'Lago de Lótus', vibe: 'Verde-musgo e rosa de flor', bg: '#F7F4D5', ink: '#0A3323', acc: '#105666', soft: '#EDE9C4', claras: ['#D7E0BE', '#EFCFCA', '#CFE0E3', '#E4E8CC'], fortes: ['#0A3323', '#839958', '#D3968C', '#105666'] },
  { nome: 'Cerejeira', vibe: 'Rosa de flor e azul lápis', bg: '#FBF3F3', ink: '#2A2F4F', acc: '#3D5D91', soft: '#F2DCDB', claras: ['#F7CED6', '#D3E0F5', '#F2DCDB', '#E9D5EC'], fortes: ['#6C0820', '#5A86CB', '#F2AEBC', '#3D5D91'] },
  { nome: 'Navy & Gold', vibe: 'Azul-marinho e dourado', bg: '#F8F4E8', ink: '#14213D', acc: '#2F4A7A', soft: '#F3E9D2', claras: ['#F2DCA4', '#D5DDEC', '#F3E9D2', '#E6E0CF'], fortes: ['#14213D', '#2F4A7A', '#E0A82E', '#8FA3C7'] },
  { nome: 'Café em Paris', vibe: 'Bege, caramelo e espresso', bg: '#F7F2EA', ink: '#3B2A20', acc: '#8B5E3C', soft: '#EFE4D6', claras: ['#E6CCB2', '#EADBC8', '#F1E7DA', '#D9C3A5'], fortes: ['#7F5539', '#B08968', '#C4A484', '#3B2A20'] },
  { nome: 'Lavanda', vibe: 'Lilás de campo francês', bg: '#F7F5FB', ink: '#2E2546', acc: '#6B5CA5', soft: '#ECE7F7', claras: ['#DDD5F1', '#E7DDF5', '#EFEAF8', '#D8C8EE'], fortes: ['#6B5CA5', '#A99AD6', '#8E7CC3', '#2E2546'] },
  { nome: 'Santorini', vibe: 'Branco e azul do mar grego', bg: '#F6F9FC', ink: '#0E2A47', acc: '#1F5FA8', soft: '#E8F1FA', claras: ['#CFE2F4', '#FBEBC0', '#E8F1FA', '#B9D4EE'], fortes: ['#1F5FA8', '#5B93CC', '#E2B23C', '#0E2A47'] },
  { nome: 'Pêssego', vibe: 'Coral e fim de tarde', bg: '#FFF6F0', ink: '#4A2318', acc: '#B9472F', soft: '#FBE3D7', claras: ['#FBD3C1', '#F7C4B2', '#FDE8DC', '#F3DDB5'], fortes: ['#B9472F', '#F49D7F', '#E8C07D', '#4A2318'] },
  { nome: 'Morango', vibe: 'Morango com chantilly', bg: '#FFF8F8', ink: '#5A1E2B', acc: '#B83246', soft: '#FFE3E8', claras: ['#F9D2D9', '#FFE3E8', '#DDEBDC', '#F5C6CE'], fortes: ['#B83246', '#EE8C9C', '#7FAF7E', '#5A1E2B'] },
  { nome: 'Açaí', vibe: 'Roxo de tigela e banana', bg: '#FAF6FB', ink: '#2B0F2E', acc: '#5B1A5F', soft: '#F0E4F1', claras: ['#E6D2E7', '#F6E7B0', '#E3EDD6', '#D9B8DC'], fortes: ['#5B1A5F', '#8E4A91', '#E2BD3F', '#9DBF77'] }
]

/** Todas as cores de todas as paletas — usadas como "cores livres" nos compromissos. */
export const CATALOGO: string[] = Array.from(new Set(THEMES.flatMap((t) => [...t.claras, ...t.fortes])))

export function applyTheme(index: number) {
  const t = THEMES[index] ?? THEMES[0]
  const r = document.documentElement.style
  r.setProperty('--bg', t.bg)
  r.setProperty('--ink', t.ink)
  r.setProperty('--acc', t.acc)
  r.setProperty('--soft', t.soft)
  t.claras.forEach((c, i) => r.setProperty(`--c${i + 1}`, c))
  t.fortes.forEach((c, i) => r.setProperty(`--d${i + 1}`, c))
  r.setProperty('--mut', `color-mix(in srgb, ${t.ink} 72%, ${t.bg})`)
  r.setProperty('--line', `color-mix(in srgb, ${t.ink} 12%, #fff)`)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg)
}

export function luminance(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16)
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
}

/** Cor de texto legível sobre uma cor de fundo qualquer. */
export function textOn(hex: string) {
  return luminance(hex) > 0.55 ? 'var(--ink)' : '#fff'
}
