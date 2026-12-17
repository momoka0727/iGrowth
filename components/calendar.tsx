import { ArrowLeftRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { type Data, categories, totals } from '@/lib/model'
import { dateAt, dateLabel, monthGrid, shift, localDay, mins } from '@/lib/date'
import { Pixel } from './art'

type Props = {
  data: Data
  today: string
  day: string
  select: (day: string) => void
  sync: () => void
}
export function Calendar({ data, today, day, select, sync }: Props) {
  const cursor = dateAt(day)
  const turn = (n: number) => {
    cursor.setMonth(cursor.getMonth() + n, 1)
    select(localDay(cursor))
  }
  const markers = new Map<string, Set<number>>()
  for (const t of data.tasks) {
    if (!markers.has(t.day)) markers.set(t.day, new Set())
    markers.get(t.day)!.add(categories.indexOf(t.category))
  }
  return (
    <section className="card stack month">
      <div className="row">
        <h2>
          <Pixel name="calendar" />
          计划日历
        </h2>
        <button className="link" onClick={sync}>
          <ArrowLeftRight size={16} />
          同步日历
        </button>
      </div>
      <div className="row">
        <button className="plain" aria-label="上个月" onClick={() => turn(-1)}>
          <ChevronLeft />
        </button>
        <b>
          {cursor.getFullYear()} 年 {cursor.getMonth() + 1} 月
        </b>
        <button className="plain" aria-label="下个月" onClick={() => turn(1)}>
          <ChevronRight />
        </button>
        <button className="btn compact" onClick={() => select(today)}>
          今天
        </button>
      </div>
      <div className="grid-week">
        {Array.from('一二三四五六日').map((c) => (
          <b key={c}>{c}</b>
        ))}
        {monthGrid(day).map((d) => (
          <button
            key={d}
            className={
              (day === d ? 'selected ' : '') +
              (today === d ? 'today ' : '') +
              (d.slice(0, 7) !== day.slice(0, 7) ? 'outside' : '')
            }
            onClick={() => select(d)}
            aria-label={dateLabel(d, true)}
            aria-pressed={day === d}
          >
            {Number(d.slice(-2))}
            <span>
              {Array.from(markers.get(d) ?? []).map((i) => (
                <i key={i} className={'c' + i} />
              ))}
              {data.goal?.day === d && <Pixel name="flag" size={13} />}
            </span>
          </button>
        ))}
      </div>
      <div className="choices">
        {categories.map((c, i) => (
          <span key={i} className={'tag c' + i}>
            {c}
          </span>
        ))}
      </div>
      {data.goal?.day === day && (
        <div className="row">
          <Pixel name="flag" />
          {data.goal.title}
        </div>
      )}
    </section>
  )
}
export function Stats({ data, today }: { data: Data; today: string }) {
  const days = Array.from({ length: 7 }, (_, i) => shift(today, i - 6))
  const week = days.map((day) =>
    totals(
      data.tasks.filter((t) => t.day === day),
      data.sessions.filter((s) => s.day === day),
    ),
  )
  const max = Math.max(1, ...week.map((w) => w.focus))
  const all = totals(data.tasks, data.sessions)
  return (
    <div className="two-col">
      <section className="card stack">
        <h2>
          <Pixel name="chart" />
          近七天专注
        </h2>
        <b className="large">{mins(week.reduce((sum, w) => sum + w.focus, 0))}</b>
        <div className="graph">
          {week.map((w, i) => (
            <div key={i}>
              <strong>{w.focus}</strong>
              <i style={{ height: Math.round((125 * w.focus) / max) + 5 }} />
              <span>{i === 6 ? '今天' : days[i].slice(5).replace('-', '/')}</span>
            </div>
          ))}
        </div>
        <p>每天专注的分钟数，按结束日期统计</p>
      </section>
      <section className="card stack milestones">
        <h2>
          <Pixel name="seed" />
          成长足迹
        </h2>
        <div className="row">
          累计完成<b>{all.done} 项任务</b>
        </div>
        <div className="row">
          累计专注<b>{mins(all.focus)}</b>
        </div>
        <div className="row">
          专注次数<b>{data.sessions.length} 次</b>
        </div>
        <h3>任务分布</h3>
        {categories.map((cat, i) => {
          const tasks = data.tasks.filter((t) => t.category === cat)
          return (
            <div className="row" key={cat}>
              <span className={'tag c' + i}>{cat}</span>
              <b>
                已完成 {tasks.filter((t) => t.done).length} / {tasks.length}
              </b>
            </div>
          )
        })}
      </section>
    </div>
  )
}
