'use client'

import { useEffect, useState } from 'react'
import { Settings as Gear } from 'lucide-react'
import { Pixel } from '@/components/art'
import { Calendar, Stats } from '@/components/calendar'
import { Banner, GoalForm, TaskForm, Timeline, type TaskActions } from '@/components/tasks'
import { FocusCard, FocusHistory, Progress, TimerDialog } from '@/components/focus'
import { Partners } from '@/components/partners'
import { Preferences } from '@/components/preferences'
import { SyncDialog } from '@/components/sync'
import { dateLabel, localDay, weekday, clock } from '@/lib/date'
import { type Data, type Task, remaining, stopTimer, streak, tasksFor } from '@/lib/model'
import { useJournal, change } from '@/lib/store'

const tabs = [
  ['今日', 'home'],
  ['日历', 'calendar'],
  ['专注', 'timer'],
  ['伙伴', 'paw'],
  ['统计', 'chart'],
] as const
type Tab = (typeof tabs)[number][0]
type Modal = 'goal' | 'settings' | 'sync' | 'options' | 'stop' | { task?: Task } | null

export default function Page() {
  const { data, error } = useJournal()
  if (!data)
    return (
      <div className="loader">
        <Pixel name="seed" size={50} />
        {error || 'iGrowth'}
      </div>
    )
  return <Journal data={data} error={error} />
}
function Journal({ data, error }: { data: Data; error: string }) {
  const [page, go] = useState<Tab>('今日')
  const [now, tick] = useState(Date.now)
  const today = localDay(new Date(now))
  const [selected, select] = useState(today)
  const day = page === '日历' ? selected : today
  const [modal, show] = useState<Modal>(null)
  const [toast, say] = useState('')
  const [cheer, celebrate] = useState(0)
  const [upgrade, ready] = useState<ServiceWorker>()
  const { timer } = data

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        if (reg.waiting) ready(reg.waiting)
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) ready(worker)
          })
        })
      })
      .catch(() => say('离线缓存安装失败，请联网刷新重试。'))
  }, [])
  useEffect(() => {
    const update = () => {
      const t = Date.now()
      tick(t)
      if (timer && remaining(timer, t) === 0) {
        change((d) => (d.timer === timer ? stopTimer(d, t, true) : d))
        say('专注完成，已保存记录！')
        celebrate((n) => n + 1)
        show((m) => (m === 'stop' ? null : m))
      }
    }
    const id = setInterval(update, timer?.started ? 500 : 10000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [timer])
  useEffect(() => {
    document.title = timer ? clock(remaining(timer, now)) + ' · iGrowth' : 'iGrowth · 成长手账'
  }, [timer, now])
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => say(''), 2600)
      return () => clearTimeout(id)
    }
  }, [toast])
  function nav(tab: Tab) {
    go(tab)
    if (tab === '日历') select(today)
    window.scrollTo({ top: 0 })
  }
  const close = () => show(null)
  const start = (task?: Task) => {
    if (timer) {
      nav('专注')
      say('请先结束当前专注')
      return
    }
    const t = Date.now()
    tick(t)
    change((d) => ({
      ...d,
      timer: { taskId: task?.id ?? null, seconds: d.minutes * 60, started: t, elapsed: 0 },
    }))
    if (page === '日历' || task) nav('专注')
  }
  const tasks = tasksFor(data, day)
  const taskActions: TaskActions = {
    start,
    edit: (task) => show({ task }),
    toggle: (task) => {
      change((d) => ({
        ...d,
        tasks: d.tasks.map((v) => (v.id === task.id ? { ...v, done: !v.done } : v)),
      }))
      if (!task.done) {
        celebrate((n) => n + 1)
        say(data.pets[data.active].happy)
      }
    },
  }
  const focusProps = {
    data,
    now,
    tasks,
    today,
    actions: { start, options: () => show('options'), stop: () => show('stop') },
  }
  const sync = () => show('sync')
  return (
    <>
      <main>
        <header className="top">
          <button className="brand" onClick={() => nav('今日')}>
            <Pixel name="seed" size={40} />
            iGrowth
          </button>
          <button className="today" onClick={() => nav('日历')}>
            {dateLabel(today)}
            <span>{weekday(today)}</span>
          </button>
          <button className="streak" onClick={() => nav('统计')}>
            <Pixel name="fire" size={23} />
            连续 {streak(data, today)} 天
          </button>
          <button className="round settings" onClick={() => show('settings')} aria-label="设置">
            <Gear size={22} />
          </button>
        </header>
        {error && <p role="alert">{error}</p>}
        {upgrade && (
          <button
            className="link"
            onClick={() => {
              navigator.serviceWorker.addEventListener(
                'controllerchange',
                () => location.reload(),
                { once: true },
              )
              upgrade.postMessage('activate')
            }}
          >
            新版本可用，点击刷新
          </button>
        )}
        {page === '今日' && (
          <>
            <Banner data={data} today={today} cheer={cheer} edit={() => show('goal')} />
            <div className="dashboard">
              <Progress {...focusProps} />
              <Timeline tasks={tasks} actions={taskActions} />
              <FocusCard {...focusProps} />
            </div>
          </>
        )}
        {page === '日历' && (
          <div className="two-col calendar-page">
            <Calendar data={data} day={day} today={today} select={select} sync={sync} />
            <Timeline tasks={tasks} actions={taskActions} day={day} />
          </div>
        )}
        {page === '专注' && (
          <div className="two-col">
            <FocusCard {...focusProps} expanded />
            <FocusHistory {...focusProps} />
          </div>
        )}
        {page === '伙伴' && <Partners data={data} />}
        {page === '统计' && <Stats data={data} today={today} />}
      </main>
      <nav aria-label="底部导航">
        <div>
          {tabs.map(([name, motif]) => (
            <button
              key={name}
              aria-current={page === name ? 'page' : undefined}
              onClick={() => nav(name)}
            >
              <Pixel name={motif} size={29} />
              {name}
              {name === '专注' && timer && <i />}
            </button>
          ))}
        </div>
      </nav>
      {modal === 'goal' && <GoalForm goal={data.goal} today={today} close={close} />}
      {modal && typeof modal === 'object' && <TaskForm day={day} task={modal.task} close={close} />}
      {(modal === 'stop' || modal === 'options') && (
        <TimerDialog now={now} mode={modal} data={data} close={close} />
      )}
      {modal === 'settings' && <Preferences data={data} close={close} sync={sync} say={say} />}
      {modal === 'sync' && <SyncDialog data={data} close={close} say={say} />}
      {toast && (
        <div role="status" className="toast">
          <Pixel name="star" size={22} />
          {toast}
        </div>
      )}
    </>
  )
}
