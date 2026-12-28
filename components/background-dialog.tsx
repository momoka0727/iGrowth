import { useState } from 'react'
import { Check } from 'lucide-react'
import { backgroundIds, backgrounds, backgroundStyle } from '@/lib/backgrounds'
import type { Data } from '@/lib/model'
import { change } from '@/lib/store'
import { Sprite } from './art'
import { Dialog } from './dialog'

export function BackgroundDialog({ data, close }: { data: Data; close: () => void }) {
  const [selected, select] = useState(data.background)
  return (
    <Dialog title="伙伴背景" close={close}>
      <div className="stack">
        <div className="background-preview" style={backgroundStyle(selected)}>
          {data.homePets.map((i) => (
            <Sprite key={i} pet={data.pets[i]} />
          ))}
        </div>
        <div className="background-options">
          {backgroundIds.map((id) => (
            <button key={id} aria-pressed={selected === id} onClick={() => select(id)}>
              <span style={backgroundStyle(id)} />
              {backgrounds[id].name}
              {selected === id && <Check size={16} />}
            </button>
          ))}
        </div>
        <button
          className="btn yellow"
          onClick={() => {
            change((d) => (d.background === selected ? d : { ...d, background: selected }))
            close()
          }}
        >
          使用此背景
        </button>
      </div>
    </Dialog>
  )
}
