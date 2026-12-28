import { useState } from 'react'
import { Clock3, Play, Pause, SlidersHorizontal, Square, Hourglass, TimerReset } from 'lucide-react'
import { type Data, type Task, remaining, totals, stopTimer, elapsed } from '@/lib/model'
import { clock, mins } from '@/lib/date'
import { change } from '@/lib/store'
import { Dialog } from './dialog'
import { Pixel, Sprite } from './art'

type Actions = { start: (task?: Task) => void; options: () => void; stop: () => void }
export type FocusProps = { data: Data; now: number; tasks: Task[]; today: string; actions: Actions }
export function Progress({ data, today, tasks, actions, now }: FocusProps) {
  const { done, count, pct, planned, focus, seconds } = totals(
    tasks,
    data.sessions.filter((s) => s.day === today),
  )
  return (
    <section className="card progress">
      <div className="row">
        <h2>
          <Pixel name="star" size={29} />
          今日进度
        </h2>
        <b className="fraction">
          <em>{done}</em> / {count}
        </b>
      </div>
      <div className="meter-line">
        <div className="meter" role="progressbar" aria-label="任务完成度" aria-valuenow={pct}>
          <i style={{ width: pct + '%' }} />
        </div>
        <b>{pct}%</b>
      </div>
      <div className="metrics">
        <span>
          <Clock3 />
          预计 {mins(planned)}
        </span>
        <span>
          <Hourglass />
          已专注 {seconds > 0 && seconds < 60 ? seconds + ' 秒' : mins(focus)}
        </span>
      </div>
      <div className="mobile-timer">
        <TimerControls data={data} actions={actions} now={now} />
      </div>
    </section>
  )
}

function TimerControls({ data, actions, now }: { data: Data; actions: Actions; now: number }) {
  const { timer } = data
  const running = timer?.started != null
  return (
    <div className="controls">
      <button
        className="btn yellow"
        onClick={() => {
          if (!timer) return actions.start()
          change((d) => ({
            ...d,
            timer: {
              ...timer,
              elapsed: elapsed(timer, Date.now()),
              started: running ? null : Date.now(),
            },
          }))
        }}
      >
        {running ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
        {timer ? (running ? '暂停' : '继续') + ' ' + clock(remaining(timer, now)) : '开始专注'}
      </button>
      {timer && (
        <button className="btn" onClick={actions.stop} aria-label="结束专注">
          <Square size={16} fill="currentColor" />
        </button>
      )}
    </div>
  )
}

export function FocusCard({
  data,
  now,
  actions,
  expanded = false,
  tasks,
}: FocusProps & { expanded?: boolean }) {
  const pet = data.pets[data.homePets[0]]
  const { timer } = data
  const [choice, choose] = useState('')
  const linked = tasks.find((t) => t.id === choice)
  const title = data.tasks.find((t) => t.id === timer?.taskId)?.title
  return (
    <section className={'card focus-card' + (expanded ? ' expanded' : '')}>
      <div className="row">
        <h2>
          <Pixel name="tomato" size={30} />
          专注计时
        </h2>
        {!timer && (
          <button aria-label="设置专注时长" className="plain" onClick={actions.options}>
            <SlidersHorizontal size={20} />
          </button>
        )}
      </div>
      {expanded && (
        <div className="focus-pet">
          <Sprite pet={pet} />
          <p>{pet.focus}</p>
        </div>
      )}
      <button className="clock" aria-label="专注时长" disabled={!!timer} onClick={actions.options}>
        {clock(timer ? remaining(timer, now) : data.minutes * 60)}
      </button>
      {timer ? (
        <p className="timer-task">{title ?? '自由专注'}</p>
      ) : (
        expanded && (
          <>
            <select aria-label="关联任务" value={choice} onChange={(e) => choose(e.target.value)}>
              <option value="">自由专注</option>
              {tasks.map((t) => (
                <option value={t.id} key={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <div className="choices">
              {[15, 25, 45, 60].map((n) => (
                <button
                  key={n}
                  aria-pressed={data.minutes === n}
                  className="chip"
                  onClick={() => change((d) => ({ ...d, minutes: n }))}
                >
                  {n} 分钟
                </button>
              ))}
            </div>
          </>
        )
      )}
      <TimerControls
        data={data}
        actions={{ ...actions, start: () => actions.start(linked) }}
        now={now}
      />
    </section>
  )
}
export function FocusHistory({ data, today }: Pick<FocusProps, 'data' | 'today'>) {
  const sessions = data.sessions.filter((s) => s.day === today)
  return (
    <section className="card stack">
      <h2>
        <Pixel name="book" />
        今日专注记录
      </h2>
      {!sessions.length && <p>完成一次专注后，会在这里留下记录。</p>}
      {sessions.reverse().map((s) => (
        <div className="row record" key={s.id}>
          <b>{s.title}</b>
          <span>{s.seconds < 60 ? s.seconds + ' 秒' : mins(Math.floor(s.seconds / 60))}</span>
        </div>
      ))}
    </section>
  )
}
export function TimerDialog({
  mode,
  data,
  close,
  now,
}: {
  now: number
  mode: 'options' | 'stop'
  data: Data
  close: () => void
}) {
  if (mode === 'options')
    return (
      <Dialog title="专注时长" close={close}>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const minutes = Number(new FormData(e.currentTarget).get('minutes'))
            change((d) => ({ ...d, minutes }))
            close()
          }}
        >
          <label>
            每次专注几分钟？
            <input
              type="number"
              required
              name="minutes"
              min={1}
              max={120}
              defaultValue={data.minutes}
            />
          </label>
          <button className="btn yellow">保存时长</button>
        </form>
      </Dialog>
    )
  const finish = (save: boolean) => {
    change((d) => stopTimer(d, Date.now(), save))
    close()
  }
  return (
    <Dialog title="结束专注？" close={close}>
      <div className="stack">
        <p>
          已专注 {data.timer ? clock(Math.floor(elapsed(data.timer, now) / 1000)) : '00:00'}
          ，保存后将计入专注记录。
        </p>
        <button className="btn yellow" onClick={() => finish(true)}>
          保存并结束
        </button>
        <button className="plain delete" onClick={() => finish(false)}>
          <TimerReset size={18} />
          放弃本次记录
        </button>
      </div>
    </Dialog>
  )
}
