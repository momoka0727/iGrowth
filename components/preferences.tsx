import { useState } from 'react'
import { CalendarSync, Download, Upload, ChevronRight, Trash2 } from 'lucide-react'
import { dataSchema, type Data, clearSamples } from '@/lib/model'
import { localDay } from '@/lib/date'
import { download, readText, json } from '@/lib/files'
import { change } from '@/lib/store'
import { Confirm, Dialog } from './dialog'

export type SettingsProps = { data: Data; close: () => void; say: (text: string) => void }
export function Preferences({ data, close, sync, say }: SettingsProps & { sync: () => void }) {
  const [backup, setBackup] = useState<Data>()
  const [error, fail] = useState('')
  const [clear, request] = useState(false)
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
    <Dialog title="设置" close={close}>
      <div className="stack">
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
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                try {
                  setBackup(dataSchema.parse(JSON.parse(await readText(file))))
                  fail('')
                } catch {
                  fail('文件无效、版本不兼容或超过 30 MB。现有数据未更改。')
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
        <p>iGrowth · v1.0</p>
      </div>
    </Dialog>
  )
}
