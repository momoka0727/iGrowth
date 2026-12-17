import { createStore, get, update } from 'idb-keyval'
import { useSyncExternalStore } from 'react'
import { dataSchema, initialData, type Data } from './model'

type Saved = { revision: number; data: Data }
type View = { data: Data | null; error: string }
let state: View = { data: null, error: '' }
const server = state
const listeners = new Set<() => void>()
let db: ReturnType<typeof createStore>,
  revision = 0,
  loading = false
let channel: BroadcastChannel | undefined
let pending = Promise.resolve()
function notify(next: View) {
  state = next
  listeners.forEach((fn) => fn())
}
async function open() {
  try {
    db = createStore('igrowth', 'journal')
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('igrowth')
      channel.onmessage = () => {
        void pending.then(refresh)
      }
    }
    await update<Saved>('main', (current) => current ?? { revision: 1, data: initialData() }, db)
    await refresh()
  } catch {
    notify({ data: state.data, error: '本地数据库不可用。请检查浏览器的存储权限后刷新。' })
  }
}
async function refresh() {
  // Keep an unsaved snapshot available for export if another tab won a write.
  if (state.error) return
  try {
    const record = await get<Saved>('main', db)
    if (record && record.revision > revision && !state.error) {
      const data = dataSchema.parse(record.data)
      revision = record.revision
      notify({ data, error: '' })
    }
  } catch {
    notify({ data: state.data, error: '读取存档失败。原始数据已保留，请检查版本或存储权限。' })
  }
}
function subscribe(fn: () => void) {
  listeners.add(fn)
  if (!loading) {
    loading = true
    void open()
  }
  return () => {
    listeners.delete(fn)
  }
}
export function useJournal() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => server,
  )
}
export function change(fn: (data: Data) => Data) {
  if (!state.data) return
  const data = fn(state.data)
  if (state.data === data) return
  const expected = revision++
  notify({ ...state, data })
  pending = pending.then(async () => {
    if (state.error) return
    let conflict = false
    try {
      await update<Saved>(
        'main',
        (current) => {
          if (current && current.revision !== expected) {
            conflict = true
            return current
          }
          return { data, revision: expected + 1 }
        },
        db,
      )
      if (conflict) {
        notify({
          data: state.data,
          error: '其他窗口也修改了存档。请先导出备份，再刷新查看最新数据。',
        })
      } else {
        channel?.postMessage(expected + 1)
      }
    } catch {
      notify({ data: state.data, error: '保存失败，请立即在设置中导出备份，并检查剩余存储空间。' })
    }
  })
}
export function currentData() {
  if (!state.data) throw new Error('存档尚未加载')
  return state.data
}

export async function waitForWrites() {
  // A second save can be queued while the first one is committing.
  let lastWrite
  do {
    lastWrite = pending
    await lastWrite
  } while (lastWrite !== pending)
  return state
}
