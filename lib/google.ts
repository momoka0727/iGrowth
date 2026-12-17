import { dateAt } from './date'
import { fromEvent, type Schedule } from './ical'
import type { Task } from './model'

const scope = 'https://www.googleapis.com/auth/calendar.app.created'
type Identity = {
  accounts: {
    oauth2: {
      initTokenClient(opts: {
        client_id: string
        scope: string
        include_granted_scopes: boolean
        callback: (token: { access_token?: string }) => void
        error_callback: () => void
      }): { requestAccessToken: () => void }
    }
  }
}
declare global {
  interface Window {
    google?: Identity
  }
}

export async function loadIdentity() {
  if (window.google?.accounts) return
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = () => resolve()
    script.onerror = () => reject(Error('连接 Google 失败，请检查网络。'))
    document.head.append(script)
  })
}
export function authorize(clientId: string) {
  return new Promise<string>((resolve, reject) => {
    const fail = () => reject(Error('未获得授权，请检查客户端 ID、网址和弹窗权限。'))
    if (!window.google?.accounts) return fail()
    window.google.accounts.oauth2
      .initTokenClient({
        client_id: clientId,
        scope,
        include_granted_scopes: false,
        callback: (response) => (response.access_token ? resolve(response.access_token) : fail()),
        error_callback: fail,
      })
      .requestAccessToken()
  })
}
export type EventItem = {
  id: string
  etag: string
  status: string
  summary?: string
  start?: { dateTime?: string }
  end?: { dateTime?: string }
  recurrence?: string[]
  recurringEventId?: string
  attendees?: unknown[]
  extendedProperties?: { private?: { igrowth?: string } }
}
export type Link = { local: string; remote: string; base: string }
export type Account = { calendar: string; links: Link[] }
export const accountKey = (client: string) => 'igrowth.sync.' + client
export function readAccount(client: string): Account | null {
  const entry = localStorage.getItem(accountKey(client))
  return entry ? JSON.parse(entry) : null
}

function signature(s: Schedule) {
  return JSON.stringify([s.day, s.start, s.minutes, s.title])
}
function eventData(t: Task) {
  const start = dateAt(t.day, t.start)
  return {
    summary: t.title,
    start: { dateTime: start.toISOString() },
    end: { dateTime: new Date(+start + t.minutes * 60000).toISOString() },
  }
}
type Action = '添加到日历' | '添加到本地' | '更新本地' | '更新日历' | '从本地移除' | '从日历移除'
export type Operation = { action: Action; task: Task; event?: EventItem }
export function planSync(tasks: Task[], items: EventItem[], links: Link[]) {
  const local = new Map(tasks.filter((t) => !t.sample).map((t) => [t.id, t]))
  const remote = new Map(items.filter((e) => e.status !== 'cancelled').map((e) => [e.id, e]))
  const mapped = new Map(links.map((link) => [link.remote, link]))
  const kept: Link[] = [],
    ops: Operation[] = [],
    conflicts: string[] = []
  let skipped = 0
  for (const event of remote.values()) {
    const link = mapped.get(event.id)
    const taskId = link?.local ?? event.extendedProperties?.private?.igrowth
    const task = taskId ? local.get(taskId) : undefined
    if (task) local.delete(task.id)
    const schedule = fromEvent(
      event.summary ?? '',
      new Date(event.start?.dateTime ?? ''),
      new Date(event.end?.dateTime ?? ''),
    )
    if (!schedule || event.recurrence || event.recurringEventId || event.attendees?.length) {
      if (link) kept.push(link)
      skipped++
      continue
    }
    const current = signature(schedule)
    if (!task) {
      const imported: Task = { ...schedule, id: crypto.randomUUID(), category: '生活', done: false }
      if (!link) ops.push({ action: '添加到本地', task: imported, event })
      else if (current === link.base) ops.push({ action: '从日历移除', event, task: imported })
      else {
        conflicts.push(imported.title)
        kept.push(link)
      }
    } else if (current === signature(task))
      kept.push({ remote: event.id, local: task.id, base: current })
    else if (link?.base === current) ops.push({ action: '更新日历', task, event })
    else if (link?.base === signature(task))
      ops.push({ action: '更新本地', task: { ...task, ...schedule }, event })
    else {
      conflicts.push(task.title)
      if (link) kept.push(link)
    }
  }
  const byLocal = new Map(links.map((l) => [l.local, l]))
  for (const task of local.values()) {
    const link = byLocal.get(task.id)
    if (!link) ops.push({ action: '添加到日历', task })
    else if (link.base === signature(task)) ops.push({ action: '从本地移除', task })
    else {
      conflicts.push(task.title)
      kept.push(link)
    }
  }
  return { ops, kept, conflicts, skipped }
}

export class GoogleCalendar {
  constructor(private token: string) {}
  private async request<T>(
    path: string,
    method = 'GET',
    body?: unknown,
    etag?: string,
  ): Promise<T> {
    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars' + path, {
      method,
      signal: AbortSignal.timeout(30000),
      headers: {
        Authorization: 'Bearer ' + this.token,
        'Content-Type': 'application/json',
        ...(etag ? { 'If-Match': etag } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!res.ok) throw Error('日历请求失败（' + res.status + '），请检查账号与权限后重新预览。')
    return res.status === 204 ? (undefined as T) : await res.json()
  }
  async create() {
    const res = await this.request<{ id: string }>('', 'POST', {
      summary: 'iGrowth',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
    return { calendar: res.id, links: [] }
  }
  async events(calendar: string) {
    const list: EventItem[] = []
    let token = ''
    do {
      const result = await this.request<{ items: EventItem[]; nextPageToken?: string }>(
        '/' +
          encodeURIComponent(calendar) +
          '/events?maxResults=2500&showDeleted=false' +
          (token ? '&pageToken=' + encodeURIComponent(token) : ''),
      )
      list.push(...result.items)
      token = result.nextPageToken ?? ''
    } while (token)
    return list
  }
  async apply(calendar: string, plan: ReturnType<typeof planSync>, tasks: Task[]) {
    const links = plan.kept.slice()
    const result = new Map(tasks.map((t) => [t.id, t]))
    const path = '/' + encodeURIComponent(calendar) + '/events'
    for (const { action, task, event } of plan.ops) {
      const url = path + '/' + encodeURIComponent(event?.id ?? '')
      let remote = event?.id
      switch (action) {
        case '添加到日历': {
          const created = await this.request<EventItem>(path, 'POST', {
            ...eventData(task),
            extendedProperties: { private: { igrowth: task.id } },
          })
          remote = created.id
          break
        }
        case '更新日历':
          await this.request(url, 'PATCH', eventData(task), event?.etag)
          break
        case '从日历移除':
          await this.request(url, 'DELETE', undefined, event?.etag)
          continue
        case '从本地移除':
          result.delete(task.id)
          continue
        default:
          result.set(task.id, task)
      }
      links.push({ local: task.id, remote: remote!, base: signature(task) })
    }
    return { tasks: Array.from(result.values()), links }
  }
}
