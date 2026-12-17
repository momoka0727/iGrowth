import { useState } from 'react'
import { Check, Download, Plus, Trash2 } from 'lucide-react'
import { AddPartner } from './add-partner'
import type { Data } from '@/lib/model'
import { change } from '@/lib/store'
import { download, json } from '@/lib/files'
import { Pixel, Sprite } from './art'
import { Confirm } from './dialog'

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
            : '复制提示词，到 ChatGPT 等工具中附上角色图片，再回来导入 JSON。最多保留 5 位伙伴。'}
        </p>
      </section>
      {modal === 'add' && <AddPartner close={close} />}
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
