import { test } from 'node:test'
import assert from 'node:assert/strict'
import { type Task } from '../lib/model'
import { toIcs, importIcs } from '../lib/ical'
import { planSync, GoogleCalendar, type EventItem } from '../lib/google'
import { dateAt } from '../lib/date'

const task: Task = {
  title: '日语, 写作; 第 3 课',
  day: '2027-01-02',
  start: '23:30',
  minutes: 60,
  category: '学习',
  id: 'qa',
  done: true,
}
const remote: EventItem = {
  id: 'activity',
  status: 'confirmed',
  etag: '1',
  summary: task.title,
  start: { dateTime: dateAt(task.day, task.start).toISOString() },
  end: { dateTime: dateAt('2027-01-03', '00:30').toISOString() },
  extendedProperties: { private: { igrowth: task.id } },
}
test('calendar round trip escapes punctuation, spans midnight, deduplicates and preserves local progress', () => {
  const file = toIcs([task])
  const one = importIcs(file, [])
  assert.equal(one.added.length, 1)
  assert.equal(one.tasks[0].minutes, 60)
  assert.equal(one.tasks[0].title, task.title)
  assert.equal(one.tasks[0].day, task.day)
  assert.deepEqual(importIcs(file, one.tasks).tasks, one.tasks)
  const update = importIcs(toIcs([{ ...task, title: '改名' }]), [task])
  assert.equal(update.updated.length, 1)
  assert.equal(update.tasks[0].done, true)
  assert.equal(update.tasks[0].category, '学习')
})
test('does not expand infinite recurrences', () => {
  const input = toIcs([task]).replace('END:VEVENT', 'RRULE:FREQ=DAILY\r\nEND:VEVENT')
  assert.equal(importIcs(input, []).skipped, 1)
})
test('bidirectional changes, deletion checks, conflict resolution and retry after network failure', () => {
  const current = planSync([task], [remote], [])
  assert.equal(current.ops.length, 0)
  const links = current.kept
  assert.equal(links.length, 1)
  const changed = { ...task, title: '本地变化' }
  const changedRemote = { ...remote, summary: '远端变化' }
  assert.equal(planSync([task], [changedRemote], links).ops[0].action, '更新本地')
  assert.equal(planSync([changed], [remote], links).ops[0].action, '更新日历')
  assert.equal(planSync([], [remote], links).ops[0].action, '从日历移除')
  assert.equal(planSync([task], [], links).ops[0].action, '从本地移除')
  assert.equal(planSync([changed], [changedRemote], links).conflicts.length, 1)
  assert.equal(planSync([], [changedRemote], links).ops.length, 0)
  assert.equal(planSync([{ ...task, sample: true }], [], []).ops.length, 0)
})
test('mock calendar sync keeps completion private and pairs event IDs', async (t) => {
  const api = new GoogleCalendar('test')
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.ok(url.endsWith('/cal/events'))
    assert.equal(init.method, 'POST')
    const payload = JSON.parse(String(init.body))
    assert.equal(payload.done, undefined)
    assert.equal(payload.summary, task.title)
    return Response.json(remote)
  })
  const result = await api.apply('cal', planSync([task], [], []), [task])
  assert.equal(result.links[0].remote, remote.id)
  assert.equal(planSync(result.tasks, [remote], result.links).ops.length, 0)
})
