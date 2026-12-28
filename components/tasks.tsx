import { useState, type CSSProperties } from 'react'
import { Check, Plus, Play, ChevronRight, Pencil, CalendarDays } from 'lucide-react'
import { backgroundStyle } from '@/lib/backgrounds'
import { categories, schedule, removeTask, type Data, type Task } from '@/lib/model'
import { dateLabel, daysBetween, dateAt, timeLabel, weekday, shift } from '@/lib/date'
import { change } from '@/lib/store'
import { Pixel, Sprite } from './art'
import { Confirm, DeleteButton, Dialog } from './dialog'

export function Banner({
  data,
  today,
  edit,
  cheer,
}: {
  data: Data
  today: string
  edit: () => void
  cheer: number
}) {
  const { goal } = data
  const days = goal ? daysBetween(today, goal.day) : 0
  return (
    <section
      className="banner"
      data-background={data.background}
      style={backgroundStyle(data.background)}
    >
      <button className="goal" onClick={edit} aria-label="编辑倒计时">
        <span className="goal-title">
          <Pixel name="flag" size={27} />
          <span>{goal ? goal.title + '倒计时' : '我的下一个目标'}</span>
          <Pencil size={16} />
        </span>
        {goal ? (
          <>
            <span className={'days digits-' + String(Math.abs(days)).length}>
              {days === 0 ? (
                <b>就是今天！</b>
              ) : (
                <>
                  <strong>{Math.abs(days)}</strong>
                  <b>{days > 0 ? '天' : '天前'}</b>
                </>
              )}
            </span>
            <span className="goal-date">
              <CalendarDays size={17} />
              {dateLabel(goal.day, true)}
            </span>
          </>
        ) : (
          <span className="btn yellow">
            <Plus size={18} />
            设置倒计时
          </span>
        )}
      </button>
      <HomePets key={cheer + '-' + data.homePets.join('-')} data={data} cheer={cheer} />
    </section>
  )
}

function HomePets({ data, cheer }: { data: Data; cheer: number }) {
  const { homePets, pets, timer } = data
  const [speaker, speak] = useState(0)
  const [pats, pat] = useState(() => homePets.map(() => 0))
  const pet = pets[homePets[speaker]]
  const lines = [pet.idle, pet.happy, '摸摸头，充满能量！', pet.name + '在这里！']
  const line = lines[(pats[speaker] + (cheer ? 1 : 0)) % lines.length]
  return (
    <div className={'hero-pets' + (homePets.length > 1 ? ' group' : '')}>
      <span
        className="speech"
        aria-live="polite"
        style={{ '--pointer': ((speaker + 0.5) / homePets.length) * 100 + '%' } as CSSProperties}
      >
        {timer?.started ? pet.focus : line}
        <Pixel name="heart" size={17} />
      </span>
      {homePets.map((index, i) => (
        <button
          key={index}
          className="hero-pet"
          onClick={() => {
            speak(i)
            pat((counts) => counts.map((n, j) => (i === j ? n + 1 : n)))
          }}
          aria-label={'和' + pets[index].name + '互动'}
        >
          <span key={pats[i]} className={pats[i] || cheer ? 'jump' : ''}>
            <Sprite pet={pets[index]} />
          </span>
        </button>
      ))}
      <Pixel className="sparkle s1" name="shine" size={20} />
      <Pixel className="sparkle s2" name="shine" size={14} />
    </div>
  )
}

export function GoalForm({
  goal,
  today,
  close,
}: {
  goal: Data['goal']
  today: string
  close: () => void
}) {
  const [deleting, remove] = useState(false)
  if (deleting)
    return (
      <Confirm
        title="删除倒计时？"
        detail="已安排的任务和专注记录会保留。"
        accept={() => {
          change((d) => ({ ...d, goal: null }))
          close()
        }}
        cancel={() => remove(false)}
      />
    )
  return (
    <Dialog title={goal ? '编辑倒计时' : '设置倒计时'} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          change((d) => ({
            ...d,
            goal: { title: String(form.get('title')).trim(), day: String(form.get('day')) },
          }))
          close()
        }}
      >
        <label>
          目标名称
          <input
            required
            pattern=".*\S.*"
            name="title"
            maxLength={36}
            placeholder="例如，第一次半程马拉松"
            defaultValue={goal?.title}
          />
        </label>
        <label>
          目标日期
          <input
            required
            name="day"
            type="date"
            min="1900-01-01"
            max="9999-12-31"
            defaultValue={goal?.day ?? shift(today, 30)}
          />
        </label>
        <div className="row">
          {goal && <DeleteButton onClick={() => remove(true)} />}
          <button className="btn yellow">保存倒计时</button>
        </div>
      </form>
    </Dialog>
  )
}

export function TaskForm({ day, task, close }: { day: string; task?: Task; close: () => void }) {
  const [deleting, remove] = useState(false)
  const [category, setCategory] = useState(task?.category ?? '学习')
  if (deleting && task) {
    const erase = (future = false) => {
      change((d) => ({ ...d, tasks: removeTask(d.tasks, task, future) }))
      close()
    }
    return (
      <Dialog title="删除这项任务？" close={() => remove(false)}>
        <div className="stack">
          <p>「{task.title}」的专注记录会保留。</p>
          <button className="btn danger" onClick={() => erase()}>
            删除本次任务
          </button>
          {task.series && (
            <button className="btn" onClick={() => erase(true)}>
              同时删除本组后续未完成任务
            </button>
          )}
          <button className="link" onClick={() => remove(false)}>
            取消
          </button>
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog title={task ? '编辑任务' : '添加任务'} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const item: Task = {
            ...task,
            id: task?.id ?? crypto.randomUUID(),
            done: task?.done ?? false,
            category,
            title: String(form.get('title')).trim(),
            day: String(form.get('day')),
            start: String(form.get('start')),
            minutes: Number(form.get('minutes')),
            sample: false,
          }
          change((d) => ({
            ...d,
            tasks: task
              ? d.tasks.map((t) => (t.id === task.id ? item : t))
              : [...d.tasks, ...schedule(item, String(form.get('repeat')))],
          }))
          close()
        }}
      >
        <label>
          任务名称
          <input
            name="title"
            required
            maxLength={120}
            pattern=".*\S.*"
            placeholder="想完成什么？"
            defaultValue={task?.title}
          />
        </label>
        <label>
          日期
          <input
            required
            name="day"
            type="date"
            min="1900-01-01"
            max="9999-11-30"
            defaultValue={task?.day ?? day}
          />
        </label>
        <div className="pair">
          <label>
            开始时间
            <input required type="time" name="start" defaultValue={task?.start ?? '09:00'} />
          </label>
          <label>
            时长（分钟）
            <input
              required
              type="number"
              name="minutes"
              min={1}
              max={1440}
              defaultValue={task?.minutes ?? 30}
            />
          </label>
        </div>
        {!task && (
          <label>
            重复安排
            <select name="repeat" defaultValue="once">
              <option value="once">仅这一次</option>
              <option value="daily">每天，连续 7 天</option>
              <option value="month">每天，连续 30 天</option>
              <option value="week">每周，连续 4 周</option>
            </select>
          </label>
        )}
        <fieldset>
          <legend>分类</legend>
          <div className="choices">
            {categories.map((cat, i) => (
              <button
                type="button"
                aria-pressed={cat === category}
                key={cat}
                className={'tag c' + i}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </fieldset>
        {task?.series && <p>这是重复安排中的一项，修改只对本次生效。</p>}
        <div className="row">
          {task && <DeleteButton onClick={() => remove(true)} />}
          <button className="btn yellow">{task ? '保存修改' : '添加任务'}</button>
        </div>
      </form>
    </Dialog>
  )
}

export type TaskActions = {
  edit: (task?: Task) => void
  start: (task: Task) => void
  toggle: (task: Task) => void
}
export function Timeline({
  tasks,
  actions,
  day,
}: {
  tasks: Task[]
  actions: TaskActions
  day?: string
}) {
  return (
    <section className="card timeline">
      <div className="row section-title">
        <h2>
          <Pixel name="clipboard" size={29} />
          {day ? dateLabel(day) + ' · ' + weekday(day) : '今日任务'}
        </h2>
        <button className="btn yellow compact" onClick={() => actions.edit()} aria-label="添加任务">
          <Plus size={19} strokeWidth={3.2} />
          添加<span>任务</span>
        </button>
      </div>
      {!tasks.length && (
        <button className="empty" onClick={() => actions.edit()}>
          <Pixel name="flower" size={36} />
          还没有任务，写下一个小计划吧
        </button>
      )}
      <ol>
        {tasks.map((t) => {
          const end = new Date(dateAt(t.day, t.start).getTime() + 60000 * t.minutes)
          return (
            <li key={t.id} className={t.done ? 'done' : ''}>
              <button className="time" onClick={() => actions.edit(t)}>
                <b>{t.start}</b>
                <span>{timeLabel(end)}</span>
              </button>
              <button
                className="checkbox"
                role="checkbox"
                aria-checked={t.done}
                aria-label={t.title}
                onClick={() => actions.toggle(t)}
              >
                <span>{t.done && <Check size={18} strokeWidth={4} />}</span>
              </button>
              <button className="task-info" onClick={() => actions.edit(t)}>
                <span>{t.title}</span>
                <span className={'tag c' + categories.indexOf(t.category)}>{t.category}</span>
              </button>
              {t.done ? (
                <button
                  className="plain detail"
                  aria-label={'查看' + t.title}
                  onClick={() => actions.edit(t)}
                >
                  <ChevronRight size={20} />
                </button>
              ) : (
                <button
                  className="round play"
                  onClick={() => actions.start(t)}
                  aria-label={'开始专注 ' + t.title}
                >
                  <Play size={15} fill="currentColor" />
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
