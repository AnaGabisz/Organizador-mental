export const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
export const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
/** Sigla do perfil alimentar (Dom, Seg...) -> índice do dia da semana. */
export const SIGLA_DIA: Record<string, number> = { Dom: 0, Seg: 1, Ter: 2, Qua: 3, Qui: 4, Sex: 5, 'Sáb': 6 }

const pad = (n: number) => String(n).padStart(2, '0')

export function iso(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function fromIso(s: string) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function startOfWeek(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  return addDays(x, -x.getDay())
}

export function weekDays(d: Date) {
  const s = startOfWeek(d)
  return Array.from({ length: 7 }, (_, i) => addDays(s, i))
}

export function todayIso() {
  return iso(new Date())
}

/** 10.5 -> "10h30" */
export function fmtHora(h: number) {
  const hh = Math.floor(h)
  const mm = Math.round((h - hh) * 60)
  return `${hh}h${mm ? pad(mm) : ''}`
}

/** "10:30", "10h30", "10" -> 10.5 */
export function parseHora(s: string): number | null {
  const m = s.trim().match(/^(\d{1,2})(?:[:h](\d{1,2}))?h?$/)
  if (!m) return null
  const h = Number(m[1])
  const mi = m[2] ? Number(m[2]) : 0
  if (h > 23 || mi > 59) return null
  return h + mi / 60
}

/** 10.5 -> "10:30" (valor de <input type="time">) */
export function toTimeInput(h: number) {
  const hh = Math.floor(h)
  const mm = Math.round((h - hh) * 60)
  return `${pad(hh)}:${pad(mm)}`
}

export function dataLonga(d: Date) {
  return `${DIAS_LONGOS[d.getDay()].toLowerCase()} · ${d.getDate()} de ${MESES[d.getMonth()]}`
}

export function saudacao() {
  const h = new Date().getHours()
  return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite'
}
