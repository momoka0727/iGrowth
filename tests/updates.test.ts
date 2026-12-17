import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as tick } from 'node:timers/promises'
import { checkInterval, monitorUpdates, type UpdateState } from '../lib/updates'

class Worker extends EventTarget {
  state = 'installing'
  transition(state: string) {
    this.state = state
    this.dispatchEvent(new Event('statechange'))
  }
}

function browser(t: TestContext) {
  const reports: UpdateState[] = []
  const doc = Object.assign(new EventTarget(), { hidden: false })
  const interval = t.mock.fn()
  const clearInterval = t.mock.fn()
  const win = Object.assign(new EventTarget(), { setInterval: interval, clearInterval })
  const reg = Object.assign(new EventTarget(), {
    active: null as Worker | null,
    installing: null as Worker | null,
    waiting: null as Worker | null,
    update: t.mock.fn(async () => {}),
  })
  const sw = Object.assign(new EventTarget(), {
    register: t.mock.fn(async () => reg),
    controller: null as Worker | null,
  })
  const nav = { onLine: true, serviceWorker: sw }
  let monitor: ReturnType<typeof monitorUpdates>
  t.after(() => monitor?.dispose())
  for (const [key, value] of Object.entries({ window: win, document: doc, navigator: nav })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
  const start = () => {
    monitor = monitorUpdates((s) => reports.push(s))
    return monitor
  }
  return { start, reg, sw, doc, win, nav, interval, reports, last: () => reports.at(-1)?.status }
}

test('startup, foreground, restored pages, online and manual checks do not overlap or run hidden', async (t) => {
  const { start, sw, reg, doc, win, interval, last } = browser(t)
  const monitor = start()
  await monitor.check()
  await tick()
  assert.deepEqual(sw.register.mock.calls[0].arguments, ['/sw.js', { updateViaCache: 'none' }])
  assert.equal(reg.update.mock.callCount(), 1)
  assert.equal(last(), 'current')
  const [check, ms] = interval.mock.calls[0].arguments
  assert.equal(ms, checkInterval)
  doc.hidden = true
  doc.dispatchEvent(new Event('visibilitychange'))
  await check()
  assert.equal(reg.update.mock.callCount(), 1)
  doc.hidden = false
  doc.dispatchEvent(new Event('visibilitychange'))
  win.dispatchEvent(new Event('online'))
  await tick()
  assert.equal(reg.update.mock.callCount(), 2)
  await check()
  win.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
  await tick()
  await monitor.check()
  assert.equal(reg.update.mock.callCount(), 5)
  monitor.dispose()
  win.dispatchEvent(new Event('online'))
  await check()
  assert.equal(reg.update.mock.callCount(), 5)
  assert.equal(win.clearInterval.mock.callCount(), 1)
})

test('first install does not reload, update waits for installation and switches only once', async (t) => {
  const { start, sw, reg, last, reports } = browser(t)
  const first = new Worker()
  reg.installing = first
  start()
  await tick()
  assert.equal(last(), 'downloading')
  first.transition('installed')
  assert.equal(last(), 'downloading')
  reg.installing = null
  sw.controller = reg.active = first
  sw.dispatchEvent(new Event('controllerchange'))
  first.transition('activated')
  assert.equal(last(), 'current')
  const second = new Worker()
  reg.installing = second
  reg.dispatchEvent(new Event('updatefound'))
  assert.equal(last(), 'downloading')
  reg.installing = null
  reg.waiting = second
  second.transition('installed')
  assert.deepEqual(reports.at(-1), { status: 'ready', worker: second })
  sw.controller = second
  sw.dispatchEvent(new Event('controllerchange'))
  sw.dispatchEvent(new Event('controllerchange'))
  second.transition('activated')
  assert.equal(last(), 'reload')
  assert.equal(reports.filter((s) => s.status === 'reload').length, 1)
})

test('an existing waiting worker is detected even without updatefound', async (t) => {
  const { start, sw, reg, last } = browser(t)
  sw.controller = reg.active = new Worker()
  reg.waiting = new Worker()
  reg.waiting.state = 'installed'
  start()
  await tick()
  assert.equal(last(), 'ready')
  assert.equal(reg.update.mock.callCount(), 0)
})

test('offline launch retries after reconnect and manual checks recover from update failure', async (t) => {
  const { start, nav, win, reg, last } = browser(t)
  nav.onLine = false
  const monitor = start()
  assert.equal(last(), 'offline')
  nav.onLine = true
  reg.update.mock.mockImplementationOnce(async () => {
    throw Error('network')
  })
  win.dispatchEvent(new Event('online'))
  await tick()
  assert.equal(last(), 'error')
  await monitor.check()
  assert.equal(last(), 'current')
})

test('a failed first installation can register again instead of updating a discarded registration', async (t) => {
  const { start, reg, sw, last } = browser(t)
  const first = new Worker()
  reg.installing = first
  const monitor = start()
  await tick()
  reg.installing = null
  first.transition('redundant')
  assert.equal(last(), 'error')
  reg.installing = new Worker()
  await monitor.check()
  assert.equal(sw.register.mock.callCount(), 2)
  assert.equal(last(), 'downloading')
})
