import ICAL from 'ical.js'
import { dateAt, localDay, timeLabel } from './date'
import type { Task } from './model'

export type Schedule = Pick<Task, 'title' | 'day' | 'start' | 'minutes'>
export function fromEvent(title: string, start: Date, end: Date): Schedule | null {
  const minutes = Math.round((end.getTime() - start.getTime()) / 60000)
  if (
    !title?.trim() ||
    title.length > 120 ||
    !Number.isFinite(minutes) ||
    minutes < 1 ||
    minutes > 1440 ||
    start.getFullYear() < 1000 ||
    start.getFullYear() > 9999
  )
    return null
  return { title: title.trim(), day: localDay(start), start: timeLabel(start), minutes }
}
export const uidFor = (task: Task) => task.uid ?? task.id + '@igrowth.local'
export function toIcs(tasks: Task[]) {
  const cal = new ICAL.Component('vcalendar')
  cal.updatePropertyWithValue('prodid', '-//iGrowth//Planner 1.0//ZH')
  cal.updatePropertyWithValue('version', '2.0')
  for (const task of tasks) {
    const item = new ICAL.Event()
    const date = dateAt(task.day, task.start)
    item.uid = uidFor(task)
    item.summary = task.title
    item.startDate = ICAL.Time.fromJSDate(date, true)
    item.endDate = ICAL.Time.fromJSDate(new Date(+date + task.minutes * 60000), true)
    item.component.updatePropertyWithValue('dtstamp', ICAL.Time.fromJSDate(new Date(), true))
    cal.addSubcomponent(item.component)
  }
  return cal.toString() + '\r\n'
}

// Do not expand unbounded recurrence rules from imported files.
export function importIcs(text: string, tasks: Task[]) {
  const cal = new ICAL.Component(ICAL.parse(text))
  if (cal.name !== 'vcalendar') throw Error('请使用标准日历文件')
  const map = new Map(tasks.map((t) => [uidFor(t), t]))
  const added: Task[] = []
  const updated: Task[] = []
  let skipped = 0
  for (const item of cal.getAllSubcomponents('vevent')) {
    try {
      const ev = new ICAL.Event(item, { exceptions: [] })
      if (
        ev.isRecurring() ||
        ev.isRecurrenceException() ||
        ev.startDate.isDate ||
        item.getFirstPropertyValue('status') === 'CANCELLED' ||
        !ev.uid ||
        ev.uid.length > 1024
      ) {
        skipped++
        continue
      }
      // A missing VTIMEZONE definition can otherwise silently shift an imported time.
      if (
        ['dtstart', 'dtend'].some(
          (key) =>
            item.getFirstProperty(key)?.getParameter('tzid') &&
            item.getFirstProperty(key)?.getFirstValue() instanceof ICAL.Time &&
            (key === 'dtstart' ? ev.startDate : ev.endDate).zone.tzid === 'floating',
        )
      ) {
        skipped++
        continue
      }
      const schedule = fromEvent(ev.summary, ev.startDate.toJSDate(), ev.endDate.toJSDate())
      if (!schedule) {
        skipped++
        continue
      }
      const saved = map.get(ev.uid)
      if (saved) {
        if (Object.entries(schedule).some(([k, v]) => saved[k as keyof Schedule] !== v))
          updated.push({ ...saved, ...schedule, sample: false })
        else skipped++
      } else {
        const task: Task = {
          ...schedule,
          id: crypto.randomUUID(),
          uid: ev.uid,
          category: '生活',
          done: false,
        }
        added.push(task)
        map.set(ev.uid, task)
      }
    } catch {
      skipped++
    }
  }
  const edits = new Map(updated.map((t) => [t.id, t]))
  return { added, updated, skipped, tasks: [...tasks, ...added].map((t) => edits.get(t.id) ?? t) }
}
