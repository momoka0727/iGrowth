import { test } from 'node:test'
import assert from 'node:assert/strict'
import { backgroundIds } from '../lib/backgrounds'
import {
  initialData,
  addPet,
  removePet,
  toggleHomePet,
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
    { version: 3 },
    { homePets: [2] },
    { homePets: [-1] },
    { homePets: [0.5] },
    { homePets: [] },
    { homePets: [1, 1] },
    { pets: [] },
    { pets: Array(11).fill(starter) },
    { pets: Array(4).fill(starter), homePets: [0, 1, 2, 3] },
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
test('old journals and backups keep the active companion on the home page', () => {
  const data = initialData(today)
  const legacy = { ...data, version: 1, homePets: undefined, background: undefined, active: 1 }
  assert.deepEqual(dataSchema.parse(JSON.parse(JSON.stringify(legacy))), { ...data, homePets: [1] })
  assert.equal(dataSchema.safeParse({ ...legacy, active: 2 }).success, false)
})
test('backgrounds survive backups and older journals default to the meadow', () => {
  const data = initialData(today)
  assert.equal(dataSchema.parse({ ...data, background: undefined }).background, 'meadow')
  for (const background of backgroundIds) {
    const journal = { ...data, homePets: [1, 0], background }
    assert.deepEqual(dataSchema.parse(JSON.parse(JSON.stringify(journal))), journal)
  }
  assert.equal(dataSchema.safeParse({ ...data, background: 'unknown' }).success, false)
})
test('imports fill free home spots, then only the house up to ten companions', () => {
  let data = toggleHomePet(initialData(today), 1)
  for (let i = 2; i < 10; i++) data = addPet(data, { ...starter, name: '猫' + i })
  assert.equal(data.pets.length, 10)
  assert.deepEqual(data.homePets, [0, 1, 2])
  assert.equal(addPet(data, starter), data)
  assert.equal(toggleHomePet(data, 9), data)
  data = toggleHomePet(toggleHomePet(data, 1), 9)
  assert.deepEqual(data.homePets, [0, 2, 9])
  assert.deepEqual(dataSchema.parse(JSON.parse(JSON.stringify(data))), data)
})
test('deletion preserves the order of remaining home companions and guarantees a fallback', () => {
  let data = initialData(today)
  assert.equal(toggleHomePet(data, 0), data)
  assert.equal(toggleHomePet(data, 2), data)
  data = toggleHomePet(addPet(data, { ...starter, name: '小杏' }), 1)
  assert.deepEqual(data.homePets, [0, 2, 1])
  data = removePet(data, 0)
  assert.deepEqual(data.homePets, [1, 0])
  assert.equal(data.pets[data.homePets[0]].name, '小杏')
  assert.deepEqual(removePet(toggleHomePet(data, 0), 0).homePets, [0])
  data = removePet(toggleHomePet(data, 0), 1)
  assert.deepEqual(data.homePets, [0])
  assert.equal(removePet(data, 0), data)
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
