import { useEffect, useReducer } from 'react'
import * as db from './db'
import type { TableName } from './types'

// Cache compartilhado por tabela: todas as telas veem o mesmo dado e tudo salva sozinho.
type Row = { id: string }
const cache: Partial<Record<TableName, Row[]>> = {}
const pending: Partial<Record<TableName, Promise<void>>> = {}
const subs = new Map<TableName, Set<() => void>>()
const timers = new Map<string, { t: ReturnType<typeof setTimeout>; patch: Record<string, unknown> }>()

function notify(table: TableName) {
  subs.get(table)?.forEach((f) => f())
}

export function reportError(e: unknown) {
  console.error(e)
  window.dispatchEvent(new CustomEvent('org-error', { detail: e instanceof Error ? e.message : String(e) }))
}

async function load(table: TableName) {
  if (!pending[table]) {
    pending[table] = db
      .list<Row>(table)
      .then((rows) => {
        cache[table] = rows
        notify(table)
      })
      .catch((e) => {
        cache[table] = cache[table] ?? []
        notify(table)
        reportError(e)
      })
      .finally(() => {
        pending[table] = undefined
      })
  }
  return pending[table]
}

// Ao voltar pro app (outra aba, outro aparelho), busca de novo o que pode ter mudado.
let lastRefresh = Date.now()
function refreshAll() {
  if (document.visibilityState !== 'visible' || Date.now() - lastRefresh < 10000) return
  lastRefresh = Date.now()
  ;(Object.keys(cache) as TableName[]).forEach((t) => {
    const salvando = [...timers.keys()].some((k) => k.startsWith(t + ':'))
    if (!salvando) load(t)
  })
}
if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', refreshAll)
  window.addEventListener('focus', refreshAll)
}

export function resetStore() {
  ;(Object.keys(cache) as TableName[]).forEach((k) => {
    delete cache[k]
    notify(k)
  })
}

export async function ensureLoaded(table: TableName) {
  if (!cache[table]) await load(table)
  return cache[table] as Row[]
}

export function useCollection<T extends Row>(table: TableName) {
  const [, force] = useReducer((x: number) => x + 1, 0)
  useEffect(() => {
    if (!subs.has(table)) subs.set(table, new Set())
    subs.get(table)!.add(force)
    if (!cache[table]) load(table)
    return () => {
      subs.get(table)!.delete(force)
    }
  }, [table])

  const items = (cache[table] ?? []) as T[]

  const add = (row: T) => {
    cache[table] = [...(cache[table] ?? []), row]
    notify(table)
    db.insert(table, row).catch((e) => {
      reportError(e)
      load(table)
    })
    return row
  }

  const addMany = (rows: T[]) => {
    cache[table] = [...(cache[table] ?? []), ...rows]
    notify(table)
    db.insertMany(table, rows).catch((e) => {
      reportError(e)
      load(table)
    })
  }

  /** Atualiza na hora e salva no banco logo depois (agrupa digitação rápida). */
  const patch = (id: string, p: Partial<T>) => {
    cache[table] = (cache[table] ?? []).map((r) => (r.id === id ? { ...r, ...p } : r))
    notify(table)
    const k = table + ':' + id
    const prev = timers.get(k)
    if (prev) clearTimeout(prev.t)
    const merged = { ...(prev?.patch ?? {}), ...p }
    timers.set(k, {
      patch: merged,
      t: setTimeout(() => {
        timers.delete(k)
        db.update(table, id, merged).catch((e) => {
          reportError(e)
          load(table)
        })
      }, 450)
    })
  }

  const del = (id: string) => {
    cache[table] = (cache[table] ?? []).filter((r) => r.id !== id)
    notify(table)
    db.remove(table, id).catch((e) => {
      reportError(e)
      load(table)
    })
  }

  const delMany = (ids: string[]) => {
    cache[table] = (cache[table] ?? []).filter((r) => !ids.includes(r.id))
    notify(table)
    db.removeMany(table, ids).catch((e) => {
      reportError(e)
      load(table)
    })
  }

  return { items, loaded: !!cache[table], add, addMany, patch, del, delMany }
}
