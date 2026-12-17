import { useMemo, useState } from 'react'
import { Check, Copy, FileUp, ImagePlus, Sparkles } from 'lucide-react'
import { readText } from '@/lib/files'
import { makePrompt, petSchema, starter, type Pet, type PromptMode } from '@/lib/pets'
import { portraitSprite, readPortrait } from '@/lib/portrait'
import { change, waitForWrites } from '@/lib/store'
import { Sprite } from './art'
import { Dialog } from './dialog'

const tabs = ['图片生成', '生成提示词', '导入 JSON'] as const
type Save = (pet: Pet) => void

export function AddPartner({ close }: { close: () => void }) {
  const [tab, select] = useState<(typeof tabs)[number]>('图片生成')
  const [mode, setMode] = useState<PromptMode>('image')
  const [image, setImage] = useState<ImageData>()
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [remove, setRemove] = useState(true)
  const [size, setSize] = useState<24 | 32 | 48>(32)
  const [profile, setProfile] = useState({
    name: '小芽',
    idle: starter.idle,
    happy: starter.happy,
    focus: starter.focus,
  })
  const sprite = useMemo(() => image && portraitSprite(image, size, remove), [image, size, remove])
  const draft = { ...starter, ...profile, sprite }
  const result = petSchema.safeParse(draft)
  const ready = !reading && sprite && result.success ? result.data : undefined
  async function save(pet: Pet) {
    if (saving) return
    setSaving(true)
    change((d) =>
      d.pets.length >= 5 ? d : { ...d, pets: [...d.pets, pet], active: d.pets.length },
    )
    await waitForWrites()
    close()
  }
  return (
    <Dialog title="添加伙伴" close={close} locked={saving}>
      <div className="stack workshop" inert={saving}>
        <div className="pet-tabs">
          {tabs.map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => select(t)}>
              {t}
            </button>
          ))}
        </div>
        <div hidden={tab !== '图片生成'}>
          <div className="stack">
            <PortraitPicker
              preview={sprite ? draft : undefined}
              onLoad={setImage}
              busy={reading}
              reading={setReading}
              selected={!!image}
            />
            {image && (
              <>
                <div className="row portrait-options">
                  <b>像素尺寸</b>
                  {([24, 32, 48] as const).map((n) => (
                    <button
                      key={n}
                      className="chip"
                      aria-pressed={size === n}
                      onClick={() => setSize(n)}
                    >
                      {n}×{n}
                    </button>
                  ))}
                </div>
                <button
                  className="row bg-switch"
                  aria-pressed={remove}
                  onClick={() => setRemove(!remove)}
                >
                  去除纯色背景 <span>{remove && <Check size={16} />}</span>
                </button>
                {!sprite && (
                  <p role="alert">
                    没有识别到可见像素，请{remove ? '关闭去背景或' : ''}换一张图片。
                  </p>
                )}
                <label>
                  伙伴昵称
                  <input
                    value={profile.name}
                    maxLength={12}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  />
                </label>
                <details>
                  <summary>自定义伙伴台词</summary>
                  {(
                    [
                      ['idle', '日常问候'],
                      ['happy', '完成任务'],
                      ['focus', '专注陪伴'],
                    ] as const
                  ).map(([key, label]) => (
                    <label className="phrase" key={key}>
                      {label}
                      <input
                        value={profile[key]}
                        maxLength={22}
                        onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
                      />
                    </label>
                  ))}
                </details>
                {!result.success && <p role="alert">昵称和三句台词都不能为空。</p>}
                <button
                  className="btn yellow"
                  disabled={!ready}
                  onClick={() => ready && save(ready)}
                >
                  添加并切换
                </button>
                <button
                  className="link"
                  disabled={!ready}
                  onClick={() => {
                    setMode('image')
                    select('生成提示词')
                  }}
                >
                  <Sparkles size={16} />
                  用这张图生成动画提示词
                </button>
              </>
            )}
          </div>
        </div>
        <div hidden={tab !== '生成提示词'}>
          <PromptBuilder
            reference={ready}
            mode={mode}
            setMode={setMode}
            next={() => select('导入 JSON')}
          />
        </div>
        <div hidden={tab !== '导入 JSON'}>
          <ImportPet save={save} />
        </div>
      </div>
    </Dialog>
  )
}

function PortraitPicker({
  preview,
  selected,
  onLoad,
  busy,
  reading,
}: {
  preview?: Pet
  selected: boolean
  onLoad: (image: ImageData) => void
  busy: boolean
  reading: (value: boolean) => void
}) {
  const [error, fail] = useState('')
  return (
    <>
      <label className="portrait-picker file">
        {preview ? <Sprite pet={preview} /> : <ImagePlus size={36} />}
        <span>{busy ? '正在读取…' : selected ? '更换图片' : '选择角色图片'}</span>
        <input
          type="file"
          aria-label="选择角色图片"
          accept="image/png,image/jpeg,image/webp,image/heic,image/heif"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            reading(true)
            fail('')
            try {
              onLoad(await readPortrait(file))
            } catch (err) {
              fail(err instanceof Error ? err.message : '图片读取失败，请重试。')
            } finally {
              reading(false)
            }
          }}
        />
      </label>
      {error && (
        <p role="alert">
          {error}
          {selected && '当前仍在预览上一张图片。'}
        </p>
      )}
      {!selected && (
        <p>
          选一张主体清晰、背景透明或纯色的图片（最多 12
          MB）。图片只在本机处理，保存为带呼吸动效的像素伙伴，不保存原图。
        </p>
      )}
    </>
  )
}

function PromptBuilder({
  reference,
  mode,
  setMode,
  next,
}: {
  reference?: Pet
  mode: PromptMode
  setMode: (m: PromptMode) => void
  next: () => void
}) {
  const [idea, describe] = useState('')
  const [copied, copy] = useState('')
  const [failed, fail] = useState(false)
  const prompt = makePrompt(idea, mode, reference)
  return (
    <div className="stack">
      <label>
        创作方式
        <select value={mode} onChange={(e) => setMode(e.target.value as PromptMode)}>
          <option value="image">参考角色图片 · 自定义动画</option>
          <option value="custom">文字描述 · 自定义动画</option>
          <option value="template">猫兔模板 · 自定义颜色</option>
        </select>
      </label>
      {mode === 'image' &&
        (reference ? (
          <div className="pet-pick">
            <Sprite pet={reference} small />
            <p>提示词含「{reference.name}」的像素点阵和台词，不含原图。也可以在对话中附上原图。</p>
          </div>
        ) : (
          <p>复制后，将提示词和角色图片一起发给 ChatGPT。也可以先在「图片生成」中制作像素草稿。</p>
        ))}
      <label>
        外观、性格或动作
        <textarea
          rows={2}
          maxLength={600}
          value={idea}
          onChange={(e) => describe(e.target.value)}
          placeholder={
            mode === 'image'
              ? '例如，保留图里的红色发夹，让它轻轻眨眼'
              : '例如，戴蓝色围巾、说话温柔的小兔'
          }
        />
      </label>
      <details>
        <summary>查看生成提示词</summary>
        <textarea
          aria-label="生成提示词内容"
          readOnly
          value={prompt}
          onFocus={(e) => e.currentTarget.select()}
          rows={6}
        />
      </details>
      <button
        className="btn yellow"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(prompt)
            copy(prompt)
            fail(false)
          } catch {
            fail(true)
          }
        }}
      >
        <Copy size={18} />
        {copied === prompt ? '已复制，发给 ChatGPT 即可' : '复制生成提示词'}
      </button>
      {failed && <p role="alert">请展开提示词手动复制。</p>}
      <button className="link" onClick={next}>
        拿到 pet.json 了，去导入
      </button>
    </div>
  )
}

function ImportPet({ save }: { save: Save }) {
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
            确认导入并切换
          </button>
        </>
      )}
    </div>
  )
}
