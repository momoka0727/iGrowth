// A check may finish before the worker has finished populating its cache.
export type UpdateState =
  | { status: 'unsupported' | 'checking' | 'downloading' | 'current' | 'offline' | 'error' }
  | { status: 'ready'; worker: ServiceWorker }
  | { status: 'reload' }

export const checkInterval = 30 * 60 * 1000

export function monitorUpdates(report: (state: UpdateState) => void) {
  const sw = navigator.serviceWorker
  const events = new AbortController()
  const options = { signal: events.signal }
  let registration: ServiceWorkerRegistration | undefined
  let controller = sw.controller
  let candidate: ServiceWorker | null = null
  let checking = false
  let switched = false

  function emit(state: UpdateState) {
    if (!events.signal.aborted && !switched) report(state)
  }

  function failed() {
    // A failed first install can leave us holding an unregistered worker.
    if (registration && !registration.active && !registration.waiting) {
      registration.removeEventListener('updatefound', inspect)
      registration = undefined
    }
    emit({ status: navigator.onLine ? 'error' : 'offline' })
  }

  function inspect() {
    if (!registration || switched || events.signal.aborted) return
    const worker = registration.installing ?? registration.waiting
    if (!worker) {
      if (!checking) emit({ status: 'current' })
      return
    }
    if (candidate !== worker) {
      candidate = worker
      worker.addEventListener(
        'statechange',
        () => {
          if (worker !== candidate) return
          if (worker.state === 'redundant') {
            candidate = null
            failed()
          } else if (worker.state === 'installed') {
            // The very first worker activates by itself. It must not reload the page.
            if (controller || registration?.active) emit({ status: 'ready', worker })
          } else if (worker.state === 'activated' && !switched) {
            emit({ status: 'current' })
          }
        },
        options,
      )
    }
    if (worker.state === 'installed' && (controller || registration.active)) {
      emit({ status: 'ready', worker })
    } else {
      emit({ status: 'downloading' })
    }
  }

  async function check() {
    if (checking || switched || events.signal.aborted || document.hidden) return
    if (registration?.waiting || registration?.installing) {
      inspect()
      return
    }
    if (!navigator.onLine) {
      emit({ status: 'offline' })
      return
    }
    checking = true
    emit({ status: 'checking' })
    try {
      if (!registration) {
        registration = await sw.register('/sw.js', { updateViaCache: 'none' })
        if (events.signal.aborted) return
        registration.addEventListener('updatefound', inspect, options)
      }
      if (!registration.installing && !registration.waiting) await registration.update()
      checking = false
      inspect()
    } catch {
      checking = false
      failed()
    }
  }

  sw.addEventListener(
    'controllerchange',
    () => {
      const previous = controller
      controller = sw.controller
      // Another window can activate an update while this one is editing.
      if (previous && controller && previous !== controller && !switched) {
        switched = true
        report({ status: 'reload' })
      }
    },
    options,
  )
  document.addEventListener('visibilitychange', check, options)
  window.addEventListener(
    'pageshow',
    (event) => {
      if (event.persisted) void check()
    },
    options,
  )
  window.addEventListener('online', check, options)
  const interval = window.setInterval(check, checkInterval)
  void check()
  return {
    check,
    dispose() {
      events.abort()
      window.clearInterval(interval)
    },
  }
}
