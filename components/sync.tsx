import { useState } from 'react'
import { Download, Upload, RefreshCw } from 'lucide-react'
import { toIcs, importIcs } from '@/lib/ical'
import {
  accountKey,
  loadIdentity,
  GoogleCalendar,
  authorize,
  planSync,
  readAccount,
} from '@/lib/google'
import { change, currentData } from '@/lib/store'
import { download, readText } from '@/lib/files'
import { localDay } from '@/lib/date'
import type { Task } from '@/lib/model'
import { Dialog } from './dialog'
import type { SettingsProps } from './preferences'

type CloudSync = {
  calendar: string
  api: GoogleCalendar
  plan: ReturnType<typeof planSync>
  source: Task[]
}
const clientKey = 'igrowth.googleClient'

export function SyncDialog({ data, close, say }: SettingsProps) {
  const [file, preview] = useState<{ result: ReturnType<typeof importIcs>; source: Task[] }>()
  const [cloud, setCloud] = useState<CloudSync>()
  const [client, setClient] = useState(
    () => localStorage.getItem(clientKey) ?? process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '',
  )
  const [loaded, ready] = useState(false)
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const [showCloud, setShowCloud] = useState(!!client)
  const [allowDelete, confirmDelete] = useState(false)
  const deletes = cloud?.plan.ops.filter((o) => o.action.endsWith('移除')).length ?? 0
  const hasCalendar = !!readAccount(client)

  async function run(fn: () => Promise<void>) {
    fail('')
    wait(true)
    try {
      await fn()
    } catch (e) {
      fail(e instanceof Error ? e.message : '同步失败，请重新预览。')
      setCloud(undefined)
    } finally {
      wait(false)
    }
  }
  const verify = (source: Task[]) => {
    if (currentData().tasks !== source) throw Error('任务已发生变化，请重新预览。')
  }
  async function connect() {
    if (!loaded) {
      await loadIdentity()
      ready(true)
      return
    }
    const api = new GoogleCalendar(await authorize(client))
    localStorage.setItem(clientKey, client)
    const account = readAccount(client) ?? (await api.create())
    localStorage.setItem(accountKey(client), JSON.stringify(account))
    const events = await api.events(account.calendar)
    const plan = planSync(data.tasks, events, account.links)
    confirmDelete(false)
    setCloud({ api, calendar: account.calendar, plan, source: data.tasks })
  }
  async function apply() {
    if (file) {
      verify(file.source)
      change((d) => ({ ...d, tasks: file.result.tasks }))
    } else if (cloud) {
      verify(cloud.source)
      const { tasks, links } = await cloud.api.apply(cloud.calendar, cloud.plan, cloud.source)
      verify(cloud.source)
      localStorage.setItem(accountKey(client), JSON.stringify({ calendar: cloud.calendar, links }))
      change((d) => ({ ...d, tasks }))
    }
    close()
    say('日历已同步')
  }
  return (
    <Dialog title="系统日历同步" close={close} locked={busy}>
      <div className="stack sync">
        {busy ? (
          <p>正在连接日历，请在弹窗中完成授权或等待操作结束。</p>
        ) : file || cloud ? (
          <>
            <h3>确认变更</h3>
            {file && (
              <p>
                将新增 {file.result.added.length} 项，按日历 UID 更新 {file.result.updated.length}{' '}
                项，跳过 {file.result.skipped} 项重复或不支持的日程。
              </p>
            )}
            {cloud && (
              <>
                <p>
                  iGrowth 专用日历共有 {cloud.plan.ops.length} 项变更。跳过 {cloud.plan.skipped}{' '}
                  项不支持的日程。
                </p>
                {!!cloud.plan.conflicts.length && (
                  <p role="alert">
                    以下任务两端都有修改，已保留原样。请先在两端改成相同内容，再同步。
                    {cloud.plan.conflicts.join('、')}
                  </p>
                )}
              </>
            )}
            <div className="preview">
              {file &&
                [...file.result.added, ...file.result.updated].map((t, i) => (
                  <p key={i}>
                    {t.day} {t.start} · {t.title}
                  </p>
                ))}
              {cloud?.plan.ops.map(({ task: t, action }, i) => (
                <p key={i}>
                  {action} · {t.day} {t.start} · {t.title}
                </p>
              ))}
            </div>
            {deletes > 0 && (
              <button
                aria-pressed={allowDelete}
                className="chip"
                onClick={() => confirmDelete(!allowDelete)}
              >
                {allowDelete ? '✓ ' : ''}允许同步上述 {deletes} 项删除
              </button>
            )}
            <div className="pair">
              <button
                className="btn"
                onClick={() => {
                  setCloud(undefined)
                  preview(undefined)
                }}
              >
                返回
              </button>
              <button
                className="btn yellow"
                disabled={!!deletes && !allowDelete}
                onClick={() => run(apply)}
              >
                确认同步
              </button>
            </div>
          </>
        ) : (
          <>
            <h3>本地日历文件</h3>
            <p>
              用系统日历打开导出的 .ics 文件，或从日历导入定时日程。只交换一次，跳过全天、重复、超过
              24 小时及无法解析的日程。
            </p>
            <div className="pair">
              <button
                className="btn"
                disabled={!data.tasks.length}
                onClick={() =>
                  download(
                    'iGrowth-' + localDay() + '.ics',
                    toIcs(data.tasks),
                    'text/calendar;charset=utf-8',
                  )
                }
              >
                <Download size={18} />
                导出 .ics
              </button>
              <label className="btn file">
                <Upload size={18} />
                导入 .ics
                <input
                  type="file"
                  accept=".ics,text/calendar"
                  onChange={(e) => {
                    const item = e.target.files?.[0]
                    e.target.value = ''
                    if (!item) return
                    run(async () => {
                      try {
                        preview({
                          result: importIcs(await readText(item, 5 * 1024 * 1024), data.tasks),
                          source: data.tasks,
                        })
                      } catch {
                        throw Error('无法解析，请选择 5 MB 内的有效 .ics 文件。')
                      }
                    })
                  }}
                />
              </label>
            </div>
            <details open={showCloud} onToggle={(e) => setShowCloud(e.currentTarget.open)}>
              <summary>通过 Google 日历双向同步</summary>
              <div className="stack">
                <p>
                  在系统日历中启用相同的 Google 账号并勾选
                  iGrowth。每次点击同步，交换专用日历中的任务名、日期和起止时间。示例、完成情况、专注记录和角色留在本机。
                </p>
                <label>
                  Google OAuth 网页客户端 ID
                  <input
                    placeholder="…apps.googleusercontent.com"
                    value={client}
                    onChange={(e) => setClient(e.target.value.trim())}
                  />
                </label>
                {!client && (
                  <p>
                    在 Google Cloud 启用 Calendar API 并创建网页客户端，将当前网址{' '}
                    {window.location.origin} 添加到已获授权的 JavaScript 来源。
                  </p>
                )}
                <button
                  className="btn yellow"
                  disabled={!client.endsWith('.apps.googleusercontent.com')}
                  onClick={() => run(connect)}
                >
                  <RefreshCw size={17} />
                  {!loaded
                    ? '加载 Google 登录'
                    : hasCalendar
                      ? '授权并预览变更'
                      : '授权并新建专用日历'}
                </button>
                {hasCalendar && <p>使用首次连接的账号。授权令牌仅在本次对话框内使用。</p>}
              </div>
            </details>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </Dialog>
  )
}
