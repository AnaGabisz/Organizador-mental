import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { getProfile, insertMany, saveProfile } from './db'
import { receitasIniciais } from './seed'
import { resetStore, reportError } from './store'
import { applyTheme } from './themes'
import type { Profile } from './types'

type AuthState = {
  ready: boolean
  userId: string | null
  email: string | null
  profile: Profile | null
  updateProfile: (p: Partial<Profile>) => void
  signOut: () => Promise<void>
  enterDemo: (nome: string) => Promise<void>
  recovering: boolean
  endRecovery: () => void
}

const Ctx = createContext<AuthState | null>(null)
const DEMO_FLAG = 'org:demo-user'
let startedFor: string | null = null

async function loadOrCreateProfile(userId: string, nomeSugerido: string): Promise<Profile> {
  const existing = await getProfile(userId)
  if (existing) return existing
  const p: Profile = { id: userId, nome: nomeSugerido || 'Você', tema: 0, perfil_alimentar: null }
  await saveProfile(p)
  await insertMany('recipes', receitasIniciais())
  return p
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [recovering, setRecovering] = useState(() => typeof window !== 'undefined' && window.location.hash.includes('type=recovery'))

  const start = useCallback(async (id: string, mail: string | null, nome: string) => {
    if (startedFor === id) return
    startedFor = id
    try {
      const p = await loadOrCreateProfile(id, nome)
      setProfile(p)
      applyTheme(p.tema)
      try {
        localStorage.setItem('org:tema', String(p.tema))
      } catch {
        /* ignora */
      }
    } catch (e) {
      reportError(e)
    }
    setUserId(id)
    setEmail(mail)
    setReady(true)
  }, [])

  useEffect(() => {
    try {
      applyTheme(Number(localStorage.getItem('org:tema')) || 0)
    } catch {
      applyTheme(0)
    }
    if (!supabase) {
      const demo = localStorage.getItem(DEMO_FLAG)
      if (demo) start('demo', null, demo)
      else setReady(true)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user
      if (u) start(u.id, u.email ?? null, (u.user_metadata?.nome as string) ?? '')
      else setReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if ((event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY') && u) start(u.id, u.email ?? null, (u.user_metadata?.nome as string) ?? '')
      if (event === 'SIGNED_OUT') {
        startedFor = null
        resetStore()
        setUserId(null)
        setProfile(null)
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [start])

  const updateProfile = useCallback(
    (patch: Partial<Profile>) => {
      setProfile((cur) => {
        if (!cur) return cur
        const next = { ...cur, ...patch }
        if (patch.tema !== undefined) {
          applyTheme(next.tema)
          try {
            localStorage.setItem('org:tema', String(next.tema))
          } catch {
            /* ignora */
          }
        }
        saveProfile(next).catch(reportError)
        return next
      })
    },
    []
  )

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut()
    else {
      localStorage.removeItem(DEMO_FLAG)
      startedFor = null
      resetStore()
      setUserId(null)
      setProfile(null)
    }
  }, [])

  const enterDemo = useCallback(
    async (nome: string) => {
      localStorage.setItem(DEMO_FLAG, nome || 'Você')
      await start('demo', null, nome)
    },
    [start]
  )

  return <Ctx.Provider value={{ ready, userId, email, profile, updateProfile, signOut, enterDemo, recovering, endRecovery: () => setRecovering(false) }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth fora do AuthProvider')
  return c
}
