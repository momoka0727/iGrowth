import { useEffect, useRef, useState } from 'react'
import { waitForWrites } from '@/lib/store'
import { monitorUpdates, type UpdateState } from '@/lib/updates'

export function useUpdates(busy: boolean) {
  const [state, setState] = useState<UpdateState>({ status: 'unsupported' })
  const monitor = useRef<ReturnType<typeof monitorUpdates> | null>(null)
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    const instance = monitorUpdates(setState)
    monitor.current = instance
    return () => {
      instance.dispose()
      monitor.current = null
    }
  }, [])

  useEffect(() => {
    if (busy || (state.status !== 'ready' && state.status !== 'reload')) return
    let stopped = false
    let observer: MutationObserver | undefined

    // Re-check after the IndexedDB transaction, both before activation and
    // before reloading. A form or timer may open between those two events.
    async function apply() {
      if (stopped || document.hidden) return
      const { data, error } = await waitForWrites()
      if (stopped || document.hidden || !data || data.timer || error) return
      if (document.querySelector('dialog:not([data-allow-update])')) {
        observer ??= new MutationObserver(apply)
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['data-allow-update'],
        })
        return
      }
      stopped = true
      observer?.disconnect()
      if (state.status === 'reload') window.location.reload()
      else if (state.status === 'ready' && state.worker.state === 'installed') {
        state.worker.postMessage('activate')
      }
    }
    void apply()
    document.addEventListener('visibilitychange', apply)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', apply)
      observer?.disconnect()
    }
  }, [state, busy])

  return { status: state.status, check: () => monitor.current?.check() }
}
