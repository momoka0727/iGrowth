import { useMemo, useRef, useState } from 'react'
import { Check, Copy, FileUp } from 'lucide-react'
import { readText } from '@/lib/files'
import { makePrompt, petSchema, type Pet, type PromptMode } from '@/lib/pets'
import { waitForWrites } from '@/lib/store'
import { Pixel, Sprite } from './art'
import { Dialog } from './dialog'

export function AddPartner({
  close,
  homeFull,
  onImport,
}: {
  close: () => void
  homeFull: boolean
  onImport: (pet: Pet) => void
}) {
  const [importing, setImporting] = useState(false)
  const [saving, setSaving] = useState(false)
  async function save(pet: Pet) {
    if (saving) return
    setSaving(true)
    onImport(pet)
    await waitForWrites()
    close()
  }
  return (
    <Dialog title="添加伙伴" close={close} locked={saving}>
      <div className="stack workshop" inert={saving}>
        <div className="pet-tabs">
          <button aria-pressed={!importing} onClick={() => setImporting(false)}>
            获取提示词
          </button>
          <button aria-pressed={importing} onClick={() => setImporting(true)}>
            导入 JSON
          </button>
        </div>
        <div hidden={importing}>
          <PromptBuilder next={() => setImporting(true)} />
        </div>
        <div hidden={!importing}>
          <ImportPet save={save} homeFull={homeFull} />
        </div>
      </div>
    </Dialog>
  )
}

function PromptBuilder({ next }: { next: () => void }) {
  const [mode, setMode] = useState<PromptMode>('image')
  const [idea, describe] = useState('')
  const [copied, setCopied] = useState('')
  const [failed, fail] = useState(false)
  const preview = useRef<HTMLTextAreaElement>(null)
  const prompt = makePrompt(idea, mode)
  const done = copied === prompt
  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied(prompt)
      fail(false)
    } catch {
      setCopied('')
      fail(true)
      const details = preview.current?.closest('details')
      if (details) details.open = true
      preview.current?.select()
    }
  }
  return (
    <div className="stack">
      <label>
        创作方式
        <select value={mode} onChange={(e) => setMode(e.target.value as PromptMode)}>
          <option value="image">参考角色图片 · 像素动画</option>
          <option value="custom">文字描述 · 像素动画</option>
          <option value="template">猫兔模板 · 自定义颜色</option>
        </select>
      </label>
      <div className="prompt-guide">
        <Pixel name="paw" size={24} />
        <p>
          {mode === 'image'
            ? '复制提示词，在 ChatGPT 等支持看图的工具里粘贴，附上角色图片一起发送。'
            : '复制提示词，粘贴到 ChatGPT 等工具的对话中发送。'}
          拿到 pet.json 后，回到这里导入。
        </p>
      </div>
      <label>
        {mode === 'template' ? '昵称、颜色或性格' : '昵称、性格或动作'}（选填）
        <textarea
          rows={2}
          maxLength={600}
          value={idea}
          onChange={(e) => describe(e.target.value)}
          placeholder={
            mode === 'image'
              ? '例如，叫小杏，保留红色发夹，偶尔眨眨眼'
              : '例如，戴蓝色围巾、说话温柔的小兔'
          }
        />
      </label>
      <details>
        <summary>查看生成提示词</summary>
        <textarea
          ref={preview}
          aria-label="生成提示词内容"
          readOnly
          value={prompt}
          onFocus={(e) => e.currentTarget.select()}
          rows={6}
        />
      </details>
      {failed && <p role="alert">自动复制失败，请手动复制上面的提示词。</p>}
      <button className="btn yellow" onClick={copy}>
        {done ? <Check size={18} /> : <Copy size={18} />}
        {done ? (mode === 'image' ? '已复制，记得在对话中附图' : '提示词已复制') : '复制生成提示词'}
      </button>
      <button className="link" onClick={next}>
        已有 pet.json，去导入
      </button>
    </div>
  )
}

function ImportPet({ save, homeFull }: { save: (pet: Pet) => void; homeFull: boolean }) {
  const [source, enter] = useState('')
  const [error, fail] = useState('')
  const pet = useMemo(() => {
    try {
      return petSchema.parse(
        JSON.parse(
          source
            .trim()
            .replace(/^```(?:json)?/i, '')
            .replace(/```$/, ''),
        ),
      )
    } catch {
      return undefined
    }
  }, [source])
  return (
    <div className="stack">
      <p>选择生成的 pet.json，或粘贴完整的 JSON 内容。预览伙伴后再确认导入。</p>
      <label className="btn file">
        <FileUp size={19} />
        选择角色文件
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            if (!/\.json$/i.test(file.name) && file.type !== 'application/json') {
              enter('')
              fail('这里只能导入 JSON 角色文档。请在生成工具的对话中发送参考图。')
              return
            }
            try {
              enter(await readText(file, 128 * 1024))
              fail('')
            } catch {
              enter('')
              fail('无法读取，请使用 128 KB 以内的 JSON 文档。')
            }
          }}
        />
      </label>
      <textarea
        placeholder="也可以直接粘贴 JSON 内容"
        aria-label="角色文档"
        rows={4}
        maxLength={131072}
        value={source}
        onChange={(e) => {
          enter(e.target.value)
          fail('')
        }}
      />
      {error && <p role="alert">{error}</p>}
      {source && !pet && <p role="alert">角色格式无效，请检查名称、台词、颜色和每帧的行宽。</p>}
      {pet && (
        <>
          <div className="pet-pick">
            <Sprite pet={pet} small />
            <b>{pet.name}</b>
            {pet.idle}
          </div>
          <button className="btn yellow" onClick={() => save(pet)}>
            {homeFull ? '仅导入小屋（首页已满）' : '导入并加入首页'}
          </button>
        </>
      )}
    </div>
  )
}
