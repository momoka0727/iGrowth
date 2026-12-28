import { z } from 'zod'
import { backgroundIds } from './backgrounds'
import { petSchema, starter, bunny, type Pet } from './pets'
import { localDay, shift } from './date'

export const categories = ['学习', '工作', '运动', '生活', '阅读'] as const
const day = z.iso.date()
const id = z
  .string()
  .min(1)
  .max(256)
  .regex(/^[a-zA-Z0-9_-]+$/)
const title = z.string().trim().min(1).max(120)
const duration = z.number().int().min(1).max(1440)
const taskSchema = z.object({
  id,
  title,
  day,
  start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  minutes: duration,
  category: z.enum(categories),
  done: z.boolean(),
  sample: z.boolean().optional(),
  series: id.optional(),
  uid: z.string().min(1).max(1024).optional(),
})
const timerSchema = z.object({
  taskId: id.nullable(),
  seconds: z.number().int().min(60).max(86400),
  elapsed: z.number().min(0).max(86400000),
  started: z.number().int().min(0).max(253402300799999).nullable(),
})
const sessionSchema = z.object({
  id,
  day,
  title,
  seconds: z.number().int().positive().max(86400),
  sample: z.boolean().optional(),
})
const unique = (xs: { id: string }[]) => new Set(xs.map((t) => t.id)).size === xs.length

export const MAX_PETS = 10
export const MAX_HOME_PETS = 3
const petIndex = z.number().int().nonnegative()
const journal = z.object({
  goal: z.object({ title: title.max(36), day, sample: z.boolean().optional() }).nullable(),
  tasks: z.array(taskSchema).refine(unique),
  pets: z.array(petSchema).min(1).max(MAX_PETS),
  background: z.enum(backgroundIds).default('meadow'),
  sessions: z.array(sessionSchema).refine(unique),
  minutes: z.number().int().min(1).max(120),
  timer: timerSchema.nullable(),
})
export const dataSchema = z
  .discriminatedUnion('version', [
    journal.extend({ version: z.literal(1), active: petIndex }),
    journal.extend({
      version: z.literal(2),
      homePets: z.array(petIndex).min(1).max(MAX_HOME_PETS),
    }),
  ])
  .transform((data) => {
    if (data.version === 2) return data
    const { active, ...rest } = data
    return { ...rest, version: 2 as const, homePets: [active] }
  })
  .refine(
    ({ pets, homePets }) =>
      homePets.every((i) => i < pets.length) && new Set(homePets).size === homePets.length,
  )
export type Data = z.infer<typeof dataSchema>
export type Task = z.infer<typeof taskSchema>
export type Timer = z.infer<typeof timerSchema>
export type Session = z.infer<typeof sessionSchema>

export function initialData(today = localDay()): Data {
  const examples: [string, string, number, Task['category']][] = [
    ['晨间拉伸', '07:30', 15, '运动'],
    ['日语单词复习', '09:00', 30, '学习'],
    ['完成个人作品集', '10:30', 90, '工作'],
    ['英语听力练习', '14:00', 45, '学习'],
    ['阅读《小王子》', '20:00', 30, '阅读'],
  ]
  return {
    version: 2,
    goal: { title: '日本旅行', day: shift(today, 36), sample: true },
    tasks: examples.map(([title, start, minutes, category], i) => ({
      id: crypto.randomUUID(),
      title,
      start,
      minutes,
      category,
      day: today,
      done: i < 2,
      sample: true,
    })),
    pets: [starter, bunny],
    background: 'meadow',
    homePets: [0],
    minutes: 25,
    timer: null,
    sessions: [
      { id: crypto.randomUUID(), day: today, title: '日语单词复习', seconds: 1800, sample: true },
    ],
  }
}
export function addPet(data: Data, pet: Pet): Data {
  const { pets, homePets } = data
  if (pets.length >= MAX_PETS) return data
  return {
    ...data,
    pets: [...pets, pet],
    homePets: homePets.length < MAX_HOME_PETS ? [...homePets, pets.length] : homePets,
  }
}
export function toggleHomePet(data: Data, index: number): Data {
  const { pets, homePets } = data
  if (!pets[index]) return data
  if (homePets.includes(index)) {
    if (homePets.length === 1) return data
    return { ...data, homePets: homePets.filter((i) => i !== index) }
  }
  if (homePets.length >= MAX_HOME_PETS) return data
  return { ...data, homePets: [...homePets, index] }
}
export function removePet(data: Data, index: number): Data {
  if (data.pets.length === 1 || !data.pets[index]) return data
  const homePets = data.homePets.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i))
  return {
    ...data,
    pets: data.pets.filter((_, i) => i !== index),
    homePets: homePets.length ? homePets : [0],
  }
}
export function clearSamples(data: Data): Data {
  return {
    ...data,
    goal: data.goal?.sample ? null : data.goal,
    tasks: data.tasks.filter((t) => !t.sample),
    sessions: data.sessions.filter((s) => !s.sample),
  }
}
export const tasksFor = (data: Data, day: string) =>
  data.tasks.filter((t) => t.day === day).sort((a, b) => a.start.localeCompare(b.start))
export function totals(tasks: Task[], sessions: Session[]) {
  const done = tasks.filter((t) => t.done).length
  const focus = sessions.reduce((n, s) => n + s.seconds, 0)
  return {
    done,
    count: tasks.length,
    pct: tasks.length ? Math.round((100 * done) / tasks.length) : 0,
    focus: Math.floor(focus / 60),
    seconds: focus,
    planned: tasks.reduce((n, t) => t.minutes + n, 0),
  }
}
export function streak(data: Data, today: string) {
  const days = new Set([...data.tasks.filter((t) => t.done), ...data.sessions].map((t) => t.day))
  let d = days.has(today) ? today : shift(today, -1)
  let n = 0
  while (days.has(d)) {
    n++
    d = shift(d, -1)
  }
  return n
}
export function elapsed(timer: Timer, now: number) {
  return Math.min(
    timer.seconds * 1000,
    timer.elapsed + (timer.started === null ? 0 : Math.max(0, now - timer.started)),
  )
}
export const remaining = (t: Timer, now: number) => t.seconds - Math.floor(elapsed(t, now) / 1000)
export function stopTimer(data: Data, now: number, save: boolean): Data {
  const t = data.timer
  if (!t) return data
  const seconds = Math.floor(elapsed(t, now) / 1000)
  if (!save || !seconds) return { ...data, timer: null }
  const end = t.started === null ? now : Math.min(now, t.started + t.seconds * 1000 - t.elapsed)
  const session = {
    id: crypto.randomUUID(),
    title: data.tasks.find((task) => task.id === t.taskId)?.title ?? '自由专注',
    day: localDay(new Date(end)),
    seconds,
  }
  return { ...data, timer: null, sessions: [...data.sessions, session] }
}

// Materialize a bounded series so each entry can be checked, rescheduled and
// synchronized independently without depending on a recurring-event engine.
export function schedule(task: Task, repeat: string) {
  const [count, step] =
    repeat === 'week' ? [4, 7] : repeat === 'month' ? [30, 1] : repeat === 'daily' ? [7, 1] : [1, 1]
  if (count === 1) return [task]
  const series = crypto.randomUUID()
  return Array.from({ length: count }, (_, i) => ({
    ...task,
    series,
    day: shift(task.day, i * step),
    id: crypto.randomUUID(),
  }))
}
export function removeTask(tasks: Task[], target: Task, future = false) {
  return tasks.filter(
    (t) =>
      t.id !== target.id &&
      !(future && target.series && target.series === t.series && t.day >= target.day && !t.done),
  )
}
