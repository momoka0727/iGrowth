import { useState } from 'react'
import {
  CalendarSync,
  Download,
  Upload,
  ChevronRight,
  ImageIcon,
  Trash2,
  RefreshCw,
} from 'lucide-react'
import { dataSchema, type Data, clearSamples } from '@/lib/model'
import { localDay } from '@/lib/date'
import { download, readText, json } from '@/lib/files'
import { change } from '@/lib/store'
import { Confirm, Dialog } from './dialog'
import { BackgroundDialog } from './background-dialog'
import type { useUpdates } from './use-updates'

export type SettingsProps = { data: Data; close: () => void; say: (text: string) => void }
type Props = SettingsProps & {
  sync: () => void
  updates: ReturnType<typeof useUpdates>
  saveError: boolean
}

export function Preferences({ data, close, sync, say, updates, saveError }: Props) {
  const [backup, setBackup] = useState<Data>()
  const [pickingBackground, pickBackground] = useState(false)
  const [error, fail] = useState('')
  const [clear, request] = useState(false)
  const [importing, setImporting] = useState(false)
  const pending = saveError
    ? '请先备份未保存的数据，自动更新已暂停。'
    : data.timer
      ? '新版已下载，本次专注结束后自动更新。'
      : '正在切换到新版本…'
  const hint = {
    checking: '正在检查更新…',
    downloading: '正在下载离线资源…',
    current: '已是最新版本',
    offline: '当前离线，联网后自动检查。',
    error: '更新失败，已保留当前版本。请稍后重试。',
    unsupported:
      process.env.NODE_ENV === 'production' ? '当前环境不支持自动更新。' : '开发模式使用热更新。',
    ready: pending,
    reload: pending,
  }
  if (pickingBackground) return <BackgroundDialog data={data} close={() => pickBackground(false)} />
  if (backup)
    return (
      <Confirm
        title="恢复这份备份？"
        detail={`内含 ${backup.tasks.length} 项任务、${backup.sessions.length} 条专注记录和 ${backup.pets.length} 个角色。恢复会覆盖当前手账和正在运行的计时。建议先导出备份。`}
        label="覆盖并恢复"
        cancel={() => setBackup(undefined)}
        accept={() => {
          change(() => backup)
          say('已恢复备份')
          close()
        }}
      />
    )
  if (clear)
    return (
      <Confirm
        title="清除示例数据？"
        detail="将移除初始任务、示例专注记录和初始倒计时。你新建或编辑过的内容会保留。"
        cancel={() => request(false)}
        accept={() => {
          change(clearSamples)
          close()
          say('示例数据已清除')
        }}
      />
    )
  return (
    <Dialog title="设置" close={close} allowUpdate={!importing}>
      <div className="stack">
        <button className="btn" onClick={() => pickBackground(true)}>
          <ImageIcon size={20} />
          伙伴背景
          <ChevronRight size={16} />
        </button>
        <button className="btn" onClick={sync}>
          <CalendarSync size={20} />
          系统日历同步
          <ChevronRight size={16} />
        </button>
        <h3>本地数据</h3>
        <p>
          手账保存在这个浏览器中。清除网站数据或更换设备前，请先导出 JSON
          备份。文件包含角色、倒计时、任务和专注记录。
        </p>
        <div className="pair">
          <button
            className="btn yellow"
            onClick={() => download('iGrowth-' + localDay() + '.json', json(data))}
          >
            <Download size={19} />
            导出备份
          </button>
          <label className="btn file">
            <Upload size={19} />
            导入备份
            <input
              type="file"
              accept=".json,application/json"
              onClick={() => setImporting(true)}
              ref={(input) => {
                if (!input) return
                const cancel = () => setImporting(false)
                input.addEventListener('cancel', cancel)
                return () => input.removeEventListener('cancel', cancel)
              }}
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                try {
                  if (!file) return
                  setBackup(dataSchema.parse(JSON.parse(await readText(file))))
                  fail('')
                } catch {
                  fail('文件无效、版本不兼容或超过 30 MB。现有数据未更改。')
                } finally {
                  setImporting(false)
                }
              }}
            />
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        {(data.goal?.sample ||
          data.tasks.some((t) => t.sample) ||
          data.sessions.some((s) => s.sample)) && (
          <button className="plain delete" onClick={() => request(true)}>
            <Trash2 size={16} />
            清除示例数据
          </button>
        )}
        <details>
          <summary>安装到主屏幕</summary>
          <p>
            iPhone 在 Safari
            中轻点分享，选择「添加到主屏幕」。电脑或安卓设备可在浏览器菜单中选择安装应用。首次使用请保持联网，等待离线资源缓存完成。
          </p>
        </details>
        <section className="update-panel">
          <div className="row">
            <b>iGrowth v{process.env.NEXT_PUBLIC_APP_VERSION}</b>
            <button
              className="link"
              onClick={updates.check}
              disabled={!['current', 'offline', 'error'].includes(updates.status)}
            >
              <RefreshCw size={16} />
              检查更新
            </button>
          </div>
          <p role="status">{hint[updates.status]}</p>
          {process.env.NEXT_PUBLIC_BUILD_REF && (
            <small>构建 {process.env.NEXT_PUBLIC_BUILD_REF}</small>
          )}
        </section>
      </div>
    </Dialog>
  )
}
