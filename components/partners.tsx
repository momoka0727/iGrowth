import { useRef, useState } from 'react'
import { Check, Download, ImageIcon, Plus, Trash2 } from 'lucide-react'
import { backgroundStyle } from '@/lib/backgrounds'
import { AddPartner } from './add-partner'
import { BackgroundDialog } from './background-dialog'
import { addPet, MAX_HOME_PETS, MAX_PETS, removePet, toggleHomePet, type Data } from '@/lib/model'
import { change } from '@/lib/store'
import { download, json } from '@/lib/files'
import { Pixel, Sprite } from './art'
import { Confirm } from './dialog'

export function Partners({ data }: { data: Data }) {
  const { pets, homePets } = data
  const habitat = useRef<HTMLElement>(null)
  const [preview, select] = useState(homePets[0])
  const [modal, show] = useState<'add' | 'delete' | 'background' | null>(null)
  const selected = pets[preview] ? preview : homePets[0]
  const pet = pets[selected]
  const full = pets.length >= MAX_PETS
  const homeFull = homePets.length >= MAX_HOME_PETS
  const close = () => show(null)
  return (
    <div className="two-col">
      <section className="card stack habitat" ref={habitat}>
        <div className="row">
          <h2>
            <Pixel name="paw" />
            我的伙伴
          </h2>
          <button className="btn compact" onClick={() => show('background')}>
            <ImageIcon size={17} />
            更换背景
          </button>
        </div>
        <div className="pet-scene" style={backgroundStyle(data.background)}>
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
          <b>
            {pets.length} / {MAX_PETS}
          </b>
        </div>
        <p aria-live="polite">
          首页展示 {homePets.length} / {MAX_HOME_PETS} ·
          {homePets.length === 1 ? ' 至少保留 1 位' : ' 点「已在首页」可移出'}
        </p>
        {pets.map((p, i) => {
          const onHome = homePets.includes(i)
          return (
            <div className="pet-pick" key={i}>
              <button
                className="pet-preview"
                aria-pressed={i === selected}
                aria-label={'查看' + p.name}
                onClick={() => {
                  select(i)
                  habitat.current?.scrollIntoView({ block: 'nearest' })
                }}
              >
                <Sprite pet={p} small />
                <b>{p.name}</b>
              </button>
              <button
                className="pet-toggle"
                aria-label={onHome ? '从首页移除' + p.name : '将' + p.name + '加入首页'}
                aria-pressed={onHome}
                disabled={onHome ? homePets.length === 1 : homeFull}
                onClick={() => change((d) => toggleHomePet(d, i))}
              >
                {onHome ? <Check size={16} /> : <Plus size={16} />}
                {onHome ? '已在首页' : '加入首页'}
              </button>
            </div>
          )
        })}
        <button className="btn yellow" disabled={full} onClick={() => show('add')}>
          <Plus size={18} />
          添加伙伴
        </button>
        <p>
          {full
            ? '小屋已满，可先导出再删除一位伙伴。'
            : '复制提示词，到 ChatGPT 等工具中附上角色图片，再回来导入 JSON。'}
        </p>
      </section>
      {modal === 'background' && <BackgroundDialog data={data} close={close} />}
      {modal === 'add' && (
        <AddPartner
          close={close}
          homeFull={homeFull}
          onImport={(p) => {
            change((d) => addPet(d, p))
            select(pets.length)
          }}
        />
      )}
      {modal === 'delete' && (
        <Confirm
          title={'和' + pet.name + '告别？'}
          detail="删除后可以通过已导出的角色文档恢复。"
          cancel={close}
          accept={() => {
            change((d) => removePet(d, selected))
            select(0)
            close()
          }}
        />
      )}
    </div>
  )
}
