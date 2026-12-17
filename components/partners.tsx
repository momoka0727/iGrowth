import { useState } from 'react'
import { Check, Copy, Download, FileUp, Plus, Trash2 } from 'lucide-react'
import { type Pet, makePrompt, petSchema } from '@/lib/pets'
import type { Data } from '@/lib/model'
import { change } from '@/lib/store'
import { download, readText, json } from '@/lib/files'
import { Pixel, Sprite } from './art'
import { Confirm, Dialog } from './dialog'

export function Partners({ data }: { data: Data }) {
  const { pets, active } = data
  const [modal, show] = useState<'add' | 'delete' | null>(null)
  const pet = pets[active]
  const close = () => show(null)
  return (
    <div className="two-col">
      <section className="card stack habitat">
        <h2>
          <Pixel name="paw" />
          我的伙伴
        </h2>
        <div className="pet-scene">
          <Sprite pet={pet} />
        </div>
        <h2>{pet.name}</h2>
        <p>{pet.idle}</p>
        <div className="pair">
          <button className="btn" onClick={() => download(pet.name + '.json', json(pet))}>
            <Download size={17} />
            导出角色
          </button>
          <button className="btn" onClick={() => show('delete')} disabled={pets.length === 1}>
            <Trash2 size={17} />
            删除角色
          </button>
        </div>
      </section>
      <section className="card stack">
        <div className="row">
          <h2>伙伴小屋</h2>
          <b>{pets.length} / 5</b>
        </div>
        {pets.map((p, i) => (
          <button
            key={i}
            aria-pressed={i === active}
            className="pet-pick"
            onClick={() => change((d) => ({ ...d, active: i }))}
          >
            <Sprite pet={p} small />
            <b>{p.name}</b>
            {i === active ? (
              <span>
                <Check size={16} />
                陪伴中
              </span>
            ) : (
              '切换'
            )}
          </button>
        ))}
        <button className="btn yellow" disabled={pets.length >= 5} onClick={() => show('add')}>
          <Plus size={18} />
          添加伙伴
        </button>
        <p>
          {pets.length === 5
            ? '小屋已满，可先导出再删除一位伙伴。'
            : '复制提示词生成角色文档，再导入到小屋。最多保留 5 位伙伴。'}
        </p>
      </section>
      {modal === 'add' && <ImportPet close={close} />}
      {modal === 'delete' && (
        <Confirm
          title={'和' + pet.name + '告别？'}
          detail="删除后可以通过已导出的角色文档恢复。"
          cancel={close}
          accept={() => {
            change((d) => ({ ...d, pets: d.pets.filter((_, i) => i !== active), active: 0 }))
            close()
          }}
        />
      )}
    </div>
  )
}
function ImportPet({ close }: { close: () => void }) {
  const [idea, describe] = useState('')
  const [custom, draw] = useState(false)
  const [copied, copy] = useState(false)
  const [source, enter] = useState('')
  const [error, fail] = useState('')
  let parsed: Pet | undefined
  try {
    parsed = petSchema.parse(
      JSON.parse(
        source
          .trim()
          .replace(/^```(?:json)?/i, '')
          .replace(/```$/, ''),
      ),
    )
  } catch {}
  const prompt = makePrompt(idea, custom)
  return (
    <Dialog title="添加伙伴" close={close}>
      <div className="stack">
        <label>
          1. 描述你想要的伙伴
          <input
            placeholder="例如，戴蓝色围巾的奶油色小兔"
            value={idea}
            onChange={(e) => {
              describe(e.target.value)
              copy(false)
            }}
          />
        </label>
        <div className="pair">
          {['猫兔模板', '自定义像素帧'].map((label, i) => (
            <button
              className="chip"
              key={label}
              aria-pressed={custom === !!i}
              onClick={() => {
                draw(!!i)
                copy(false)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <details>
          <summary>查看生成提示词</summary>
          <textarea readOnly value={prompt} onFocus={(e) => e.target.select()} rows={5} />
        </details>
        <button
          className="btn yellow"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt)
              copy(true)
            } catch {
              fail('请展开提示词手动复制。')
            }
          }}
        >
          <Copy size={18} />
          {copied ? '已复制，发给 ChatGPT 即可' : '复制生成提示词'}
        </button>
        <b>2. 导入生成的 JSON 角色文档</b>
        <label className="btn file">
          <FileUp size={19} />
          选择角色文件
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              try {
                enter(await readText(file, 128 * 1024))
                fail('')
              } catch {
                fail('无法读取，请使用 128 KB 以内的 JSON 文档。')
              }
            }}
          />
        </label>
        <textarea
          placeholder="也可以直接粘贴 JSON 内容"
          aria-label="角色文档"
          rows={3}
          maxLength={131072}
          value={source}
          onChange={(e) => {
            enter(e.target.value)
            fail('')
          }}
        />
        {error && <p role="alert">{error}</p>}
        {source && !parsed && (
          <p role="alert">角色格式无效，请检查名称、台词、颜色和每帧的行宽。</p>
        )}
        {parsed && (
          <>
            <div className="pet-pick">
              <Sprite pet={parsed} small />
              <b>{parsed.name}</b>
              {parsed.idle}
            </div>
            <button
              className="btn yellow"
              onClick={() => {
                change((d) =>
                  d.pets.length >= 5
                    ? d
                    : { ...d, pets: [...d.pets, parsed!], active: d.pets.length },
                )
                close()
              }}
            >
              确认导入并切换
            </button>
          </>
        )}
      </div>
    </Dialog>
  )
}
