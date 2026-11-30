import { supabase } from './supabase'
import type { Profile, TableName } from './types'

// Camada de dados única: usa o Supabase quando configurado e o localStorage no modo demonstração.
// Cada usuário só enxerga as próprias linhas (garantido pelas políticas RLS em supabase/schema.sql).

const LS = (t: string) => `org:${t}`
const readLocal = <T,>(t: string): T[] => {
  try {
    return JSON.parse(localStorage.getItem(LS(t)) || '[]') as T[]
  } catch {
    return []
  }
}
const writeLocal = (t: string, rows: unknown[]) => {
  try {
    localStorage.setItem(LS(t), JSON.stringify(rows))
  } catch {
    /* armazenamento cheio ou bloqueado */
  }
}

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

export async function list<T extends { id: string }>(table: TableName): Promise<T[]> {
  if (!supabase) return readLocal<T>(table)
  const { data, error } = await supabase.from(table).select('*').order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as T[]
}

export async function insert<T extends { id: string }>(table: TableName, row: T): Promise<T> {
  if (!supabase) {
    writeLocal(table, [...readLocal<T>(table), row])
    return row
  }
  const { data, error } = await supabase.from(table).insert(row).select().single()
  if (error) throw error
  return data as T
}

export async function insertMany<T extends { id: string }>(table: TableName, rows: T[]): Promise<void> {
  if (!rows.length) return
  if (!supabase) {
    writeLocal(table, [...readLocal<T>(table), ...rows])
    return
  }
  const { error } = await supabase.from(table).insert(rows)
  if (error) throw error
}

export async function update<T extends { id: string }>(table: TableName, id: string, patch: Partial<T>): Promise<void> {
  if (!supabase) {
    writeLocal(table, readLocal<T>(table).map((r) => (r.id === id ? { ...r, ...patch } : r)))
    return
  }
  const { error } = await supabase.from(table).update(patch as Record<string, unknown>).eq('id', id)
  if (error) throw error
}

export async function remove(table: TableName, id: string): Promise<void> {
  if (!supabase) {
    writeLocal(table, readLocal<{ id: string }>(table).filter((r) => r.id !== id))
    return
  }
  const { error } = await supabase.from(table).delete().eq('id', id)
  if (error) throw error
}

export async function removeMany(table: TableName, ids: string[]): Promise<void> {
  if (!ids.length) return
  if (!supabase) {
    writeLocal(table, readLocal<{ id: string }>(table).filter((r) => !ids.includes(r.id)))
    return
  }
  const { error } = await supabase.from(table).delete().in('id', ids)
  if (error) throw error
}

// ---------- Perfil ----------
export async function getProfile(userId: string): Promise<Profile | null> {
  if (!supabase) {
    try {
      return JSON.parse(localStorage.getItem(LS('profile')) || 'null') as Profile | null
    } catch {
      return null
    }
  }
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data as Profile | null
}

export async function saveProfile(p: Profile): Promise<void> {
  if (!supabase) {
    try {
      localStorage.setItem(LS('profile'), JSON.stringify(p))
    } catch {
      /* ignora */
    }
    return
  }
  const { error } = await supabase.from('profiles').upsert(p)
  if (error) throw error
}
