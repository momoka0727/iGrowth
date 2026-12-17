import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  initialData,
  clearSamples,
  dataSchema,
  remaining,
  stopTimer,
  tasksFor,
  totals,
  streak,
  schedule,
  removeTask,
} from '../lib/model'
import { petSchema, starter } from '../lib/pets'
import { dateAt, daysBetween, monthGrid, shift } from '../lib/date'

const today = '2026-12-17'
test('local calendar math covers month and year boundaries and leap years', () => {
  assert.equal(shift('2026-12-31', 1), '2027-01-01')
  assert.equal(daysBetween('2024-02-28', '2024-03-01'), 2)
  assert.equal(monthGrid(today)[0], '2026-11-30')
  assert.equal(monthGrid('2026-03-01').length, 42)
})
test('backup round trip keeps data, rejects unsupported dates, duplicate IDs and invalid characters', () => {
  const data = initialData(today)
  assert.deepEqual(dataSchema.parse(JSON.parse(JSON.stringify(data))), data)
  for (const bad of [
    { version: 2 },
    { active: 4 },
    { pets: Array(6).fill(starter) },
    { goal: { title: 'x', day: '2026-02-29' } },
    { tasks: [...data.tasks, data.tasks[0]] },
  ]) {
    assert.equal(dataSchema.safeParse({ ...data, ...bad }).success, false)
  }
  const frame = Array(8).fill('...xx...')
  const pet = { ...starter, sprite: { palette: { x: '#aa0044' }, frames: [frame, frame] } }
  assert.equal(petSchema.safeParse(pet).success, true)
  for (const row of ['..x....', '...yy...']) {
    assert.equal(
      petSchema.safeParse({ ...pet, sprite: { ...pet.sprite, frames: [[row, ...frame.slice(1)]] } })
        .success,
      false,
    )
  }
})
test('removing seed entries preserves custom tasks and derived totals', () => {
  const data = initialData(today)
  data.tasks.push({ ...data.tasks[0], id: 'real', sample: false })
  const clean = clearSamples(data)
  assert.equal(clean.goal, null)
  assert.equal(tasksFor(clean, today).length, 1)
  assert.equal(totals(clean.tasks, clean.sessions).pct, 100)
  assert.equal(totals([], []).pct, 0)
  assert.equal(streak(clean, shift(today, 1)), 1)
})
test('timer survives suspension, respects pause, caps sessions and credits actual end day', () => {
  const data = initialData(today)
  const now = +dateAt(today, '23:48')
  const paused = { taskId: data.tasks[0].id, seconds: 1500, started: null, elapsed: 1200000 }
  assert.equal(remaining(paused, now), 300)
  data.timer = { ...paused, started: now }
  const stopped = stopTimer(data, now + 3600000, true)
  assert.equal(stopped.timer, null)
  assert.equal(stopped.sessions.at(-1)?.seconds, 1500)
  assert.equal(stopped.sessions.at(-1)?.day, today)
  assert.equal(stopTimer(stopped, now, true).sessions.length, 2)
  assert.equal(stopTimer(data, now, false).sessions.length, 1)
})
test('repeated plans cross years and deleting future tasks preserves completed work', () => {
  const entries = schedule(initialData(today).tasks[2], 'week')
  assert.equal(entries.length, 4)
  assert.equal(entries[3].day, '2027-01-07')
  assert.equal(new Set(entries.map((t) => t.id)).size, 4)
  entries[2].done = true
  assert.deepEqual(removeTask(entries, entries[1], true), [entries[0], entries[2]])
})

test('custom companion file imports and keeps all frames on backup', async () => {
  const { readFile } = await import('node:fs/promises')
  const example = petSchema.parse(
    JSON.parse(await readFile(new URL('../docs/mochi.json', import.meta.url), 'utf8')),
  )
  const data = initialData(today)
  data.pets.push(example)
  assert.equal(dataSchema.parse(JSON.parse(JSON.stringify(data))).pets[2].sprite?.frames.length, 5)
})
