import { supabase } from './supabase'

// Chave pública VAPID (pode ficar no código; a privada fica só no Supabase)
export const VAPID_PUBLIC = 'BFg22uKhF3g2eesHQEoefrsM9j0OzDOnSI5bsYmogndndaTHbX_q9OLm0eWKZ_jSo21xSAIfRQO-5g0g_bJMx7k'

export const pushSuportado = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const instalado = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true

function b64ToBytes(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

async function idDe(endpoint: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint))
  return Array.from(new Uint8Array(h)).slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function inscritoNesteAparelho() {
  if (!pushSuportado()) return false
  const reg = await navigator.serviceWorker.getRegistration()
  return !!(await reg?.pushManager.getSubscription())
}

/** Pede permissão, inscreve este aparelho e salva no banco. */
export async function ativarNesteAparelho(): Promise<'ok' | 'negado' | 'sem-suporte' | 'sem-servidor'> {
  if (!pushSuportado()) return 'sem-suporte'
  if (!supabase) return 'sem-servidor'
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return 'negado'
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC) }))
  const j = sub.toJSON()
  const { error } = await supabase.from('push_subscriptions').upsert({ id: await idDe(sub.endpoint), endpoint: sub.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth, aparelho: navigator.userAgent.slice(0, 120) })
  if (error) throw error
  return 'ok'
}

export async function desativarNesteAparelho() {
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  if (supabase) await supabase.from('push_subscriptions').delete().eq('id', await idDe(sub.endpoint))
  await sub.unsubscribe()
}

/** Pede pro servidor mandar uma notificação de teste pra todos os aparelhos da pessoa. */
export async function enviarTeste() {
  if (!supabase) throw new Error('Supabase não configurado')
  const { data, error } = await supabase.functions.invoke('lembretes', { body: { teste: true } })
  if (error) throw error
  return data as { enviados: number }
}
