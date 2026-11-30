// Edge Function "lembretes" — roda a cada minuto (pg_cron) e manda as notificações da agenda.
// Também aceita { teste: true } de uma pessoa logada pra mandar um aviso de teste.
// Secrets necessários: VAPID_PRIVATE_JWK e CRON_SECRET (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já vêm prontos).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { buildPushHTTPRequest } from 'npm:@pushforge/builder@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const VAPID = Deno.env.get('VAPID_PRIVATE_JWK')!
const CRON_SECRET = Deno.env.get('CRON_SECRET') ?? ''
const db = createClient(SUPABASE_URL, SERVICE_KEY)

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
}
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

type Sub = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string }
type Msg = { title: string; body: string; url: string; tag: string }

async function enviar(sub: Sub, msg: Msg): Promise<boolean> {
  const { endpoint, headers, body } = await buildPushHTTPRequest({
    privateJWK: VAPID,
    subscription: { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
    message: { payload: msg, adminContact: 'mailto:organizador@example.com', options: { ttl: 900, urgency: 'high', topic: msg.tag.slice(0, 32).replace(/[^A-Za-z0-9_-]/g, '') } }
  })
  const r = await fetch(endpoint, { method: 'POST', headers, body })
  if (r.status === 404 || r.status === 410) await db.from('push_subscriptions').delete().eq('id', sub.id) // inscrição expirada
  return r.ok
}

/** Data (AAAA-MM-DD) e minuto do dia agora, no fuso da pessoa. */
function agora(fuso: string) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date())
  const g = (t: string) => p.find((x) => x.type === t)!.value
  return { data: `${g('year')}-${g('month')}-${g('day')}`, min: Number(g('hour')) * 60 + Number(g('minute')) }
}
const hhmm = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`
const toMin = (s: string) => { const [h, m] = (s || '').split(':').map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : null }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const body = await req.json().catch(() => ({}))

  // ---------- teste, pedido pela própria pessoa ----------
  if (body?.teste) {
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
    const { data: u } = await db.auth.getUser(token)
    if (!u?.user) return json({ erro: 'não autenticado' }, 401)
    const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', u.user.id)
    let enviados = 0
    for (const s of subs ?? []) if (await enviar(s, { title: 'Organizador ☀️', body: 'Notificações funcionando! Você vai receber os lembretes da agenda aqui.', url: '/agenda', tag: 'teste' })) enviados++
    return json({ enviados })
  }

  // ---------- rodada do agendador ----------
  if (!CRON_SECRET || req.headers.get('x-cron-secret') !== CRON_SECRET) return json({ erro: 'proibido' }, 403)

  const { data: subs } = await db.from('push_subscriptions').select('*')
  const porUser = new Map<string, Sub[]>()
  for (const s of subs ?? []) porUser.set(s.user_id, [...(porUser.get(s.user_id) ?? []), s])
  if (!porUser.size) return json({ enviados: 0 })

  const { data: perfis } = await db.from('profiles').select('id, prefs, perfil_alimentar').in('id', [...porUser.keys()])
  let enviados = 0

  for (const p of perfis ?? []) {
    const n = { ativo: true, antecedencia: 15, categorias: ['trabalho', 'treino', 'faculdade', 'pessoal', 'refeicoes'], ...(p.prefs?.notif ?? {}) }
    if (!n.ativo) continue
    const { data: hoje, min } = agora(p.prefs?.fuso || 'America/Sao_Paulo')
    const alvo = min + n.antecedencia // avisa o que começa daqui a "antecedência" minutos
    const lembretes: (Msg & { ref: string })[] = []

    const { data: evs } = await db.from('events').select('id, titulo, inicio, categoria, tipo_treino').eq('user_id', p.id).eq('data', hoje)
    for (const e of evs ?? []) {
      const ini = Math.round(e.inicio * 60)
      if (!n.categorias.includes(e.categoria) || ini < alvo - 4 || ini > alvo) continue
      lembretes.push({ ref: `ev:${e.id}:${hoje}`, tag: `ev-${e.id}`, url: e.categoria === 'treino' ? '/treino' : '/agenda', title: `${e.titulo} às ${hhmm(ini)}`, body: n.antecedencia >= 60 ? 'Daqui a 1 hora.' : `Começa em ${n.antecedencia} min.` })
    }

    const pa = p.perfil_alimentar ?? {}
    if (n.categorias.includes('refeicoes') && pa.refeicoesNaAgenda !== false) {
      const hor = { cafe: '08:00', almoco: '12:30', jantar: '19:30', ...(pa.horarios ?? {}) } as Record<string, string>
      const { data: refs } = await db.from('meal_plan').select('id, refeicao, recipe_id, texto').eq('user_id', p.id).eq('data', hoje)
      for (const m of refs ?? []) {
        const ini = toMin(hor[m.refeicao])
        if (ini == null || ini < alvo - 4 || ini > alvo) continue
        let nome = m.texto ?? ''
        if (m.recipe_id) { const { data: r } = await db.from('recipes').select('nome').eq('id', m.recipe_id).maybeSingle(); nome = r?.nome ?? nome }
        const lbl = ({ cafe: 'Café', almoco: 'Almoço', jantar: 'Jantar' } as Record<string, string>)[m.refeicao]
        lembretes.push({ ref: `meal:${m.id}:${hoje}`, tag: `meal-${m.id}`, url: m.recipe_id ? `/comida/receitas/${m.recipe_id}` : '/comida', title: `${lbl} às ${hhmm(ini)}`, body: nome ? `No cardápio: ${nome}` : 'Hora de comer!' })
      }
    }

    for (const l of lembretes) {
      // evita mandar o mesmo lembrete duas vezes
      const { error } = await db.from('notifications_sent').insert({ user_id: p.id, ref: l.ref })
      if (error) continue
      for (const s of porUser.get(p.id) ?? []) if (await enviar(s, l)) enviados++
    }
  }
  return json({ enviados })
})
