import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Chips, Icon, MultiChips } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import type { PerfilAlimentar as PA } from '../../lib/types'
import { usePerfil } from './shared'

const SINGLE: [string, keyof PA, string[], string?][] = [
  ['Objetivo', 'objetivo', ['Saúde geral', 'Perder gordura', 'Manter', 'Ganhar massa', 'Performance']],
  ['Cozinho pra', 'pessoas', ['1', '2', '3', '4+'], 'pessoas'],
  ['Dia de preparo', 'dia', ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']],
  ['Tempo pra cozinhar nesse dia', 'tempo', ['1h', '2h', '3h']],
  ['Na cozinha eu sou', 'nivel', ['Iniciante', 'Intermediário', 'Confiante']],
  ['Tipo de alimentação', 'dieta', ['Sem restrição', 'Vegetariana', 'Vegana', 'Pescetariana', 'Low carb', 'Sem glúten']],
  ['Orçamento', 'orcamento', ['Econômico', 'Moderado', 'Premium']],
  ['Tempo máximo por receita', 'tmax', ['20 min', '30 min', '45 min', '60 min'], 'dias de semana']
]
const MULTI: [string, keyof PA, string[], string][] = [
  ['Equipamentos', 'equip', ['Forno', 'Air fryer', 'Panela de pressão', 'Micro-ondas'], 'vários'],
  ['Alergias e intolerâncias', 'alergias', ['Lactose', 'Ovo', 'Glúten', 'Amendoim', 'Frutos do mar'], 'nunca aparecem'],
  ['Não gosto de', 'naogosto', ['Abobrinha', 'Cebola', 'Coentro', 'Brócolis', 'Peixe', 'Berinjela', 'Cogumelo'], 'nunca aparecem']
]

export default function PerfilAlimentar() {
  const { updateProfile } = useAuth()
  const p = usePerfil()
  const set = (patch: Partial<PA>) => updateProfile({ perfil_alimentar: { ...p, ...patch } })

  const card = (title: string, hint: string | undefined, body: ReactNode) => (
    <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }} key={title}>
      <div className="between"><b style={{ fontSize: 14 }}>{title}</b>{hint && <span className="muted" style={{ fontSize: 11 }}>{hint}</span>}</div>
      {body}
    </div>
  )

  return (
    <div className="page">
      <Link to="/comida" className="row muted" style={{ fontSize: 13, fontWeight: 700, gap: 6 }}>{Icon.back()} Alimentação</Link>
      <div>
        <h1 className="h1">Meu perfil alimentar</h1>
        <div className="muted" style={{ fontSize: 13, marginTop: 4, lineHeight: 1.45 }}>Tudo salva sozinho. O app usa isso nas receitas, no cardápio, no preparo e no mercado.</div>
      </div>
      {SINGLE.slice(0, 5).map(([t, k, opts, h]) => card(t, h, <Chips options={opts} value={p[k] as string} onChange={(v) => set({ [k]: v } as Partial<PA>)} />))}
      {card(MULTI[0][0], MULTI[0][3], <MultiChips options={MULTI[0][2]} value={p.equip} onChange={(v) => set({ equip: v })} />)}
      {card(SINGLE[5][0], undefined, <Chips options={SINGLE[5][2]} value={p.dieta} onChange={(v) => set({ dieta: v })} />)}
      {MULTI.slice(1).map(([t, k, opts, h]) => card(t, h, <MultiChips options={opts} value={p[k] as string[]} onChange={(v) => set({ [k]: v } as Partial<PA>)} />))}
      {SINGLE.slice(6).map(([t, k, opts, h]) => card(t, h, <Chips options={opts} value={p[k] as string} onChange={(v) => set({ [k]: v } as Partial<PA>)} />))}
      {card('Refeições na agenda', 'aparecem tracejadas', (
        <>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={p.refeicoesNaAgenda} onClick={() => set({ refeicoesNaAgenda: true })}>Mostrar</button>
            <button type="button" className="chip" aria-pressed={!p.refeicoesNaAgenda} onClick={() => set({ refeicoesNaAgenda: false })}>Não mostrar</button>
          </div>
          {p.refeicoesNaAgenda && (
            <div className="cols3">
              {(['cafe', 'almoco', 'jantar'] as const).map((k) => (
                <label key={k} className="field">{{ cafe: 'Café', almoco: 'Almoço', jantar: 'Jantar' }[k]}
                  <input className="input" type="time" value={p.horarios[k]} onChange={(e) => e.target.value && set({ horarios: { ...p.horarios, [k]: e.target.value } })} />
                </label>
              ))}
            </div>
          )}
        </>
      ))}
      <button type="button" role="switch" aria-checked={p.macros} className="card pad between" onClick={() => set({ macros: !p.macros })} style={{ textAlign: 'left' }}>
        <span><b style={{ fontSize: 14 }}>Mostrar calorias e macros</b><br /><span className="muted" style={{ fontSize: 11.5 }}>Opcional. Desligado, o app não mostra números.</span></span>
        <span style={{ width: 48, height: 28, borderRadius: 14, position: 'relative', flex: 'none', background: p.macros ? 'var(--acc)' : 'var(--line)' }}>
          <span style={{ position: 'absolute', top: 3, left: p.macros ? 23 : 3, width: 22, height: 22, borderRadius: 11, background: '#fff', transition: 'left .15s' }} />
        </span>
      </button>
      <Link to="/comida/receitas" className="btn">Ver receitas pro meu perfil</Link>
    </div>
  )
}
