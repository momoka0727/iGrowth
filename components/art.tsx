import { useMemo, type CSSProperties } from 'react'
import { colors, iconPixels, pixelPaths, type Motif } from '@/lib/pixels'
import { petFrames, type Pet } from '@/lib/pets'

const cached = new Map<Motif, ReturnType<typeof iconPixels>>()
function Raster({
  grid,
  palette,
  size,
  className,
}: {
  grid: ReturnType<typeof pixelPaths>
  palette: Record<string, string>
  size: number
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${grid.width} ${grid.height}`}
      shapeRendering="crispEdges"
    >
      {Object.entries(grid.paths).map(([key, d]) => (
        <path fill={palette[key]} d={d} key={key} />
      ))}
    </svg>
  )
}
export function Pixel({
  name,
  size = 26,
  className,
}: {
  name: Motif
  size?: number
  className?: string
}) {
  if (!cached.has(name)) cached.set(name, iconPixels(name))
  return <Raster grid={cached.get(name)!} palette={colors} size={size} className={className} />
}
export function Sprite({ pet, small = false }: { pet: Pet; small?: boolean }) {
  const { palette, frames } = useMemo(() => petFrames(pet), [pet])
  return (
    <span className={'sprite ' + (pet.sprite ? 'custom' : 'template') + (small ? ' small' : '')}>
      {frames.map((rows, i) => (
        <span
          key={i}
          className="frame"
          style={
            pet.sprite
              ? ({
                  animationDuration: frames.length * 0.36 + 's',
                  animationDelay: i * 0.36 + 's',
                  animationTimingFunction:
                    'linear(0 0% ' +
                    100 / frames.length +
                    '%, 1 ' +
                    100 / frames.length +
                    '% 100%)',
                } as CSSProperties)
              : undefined
          }
        >
          <Raster grid={pixelPaths(rows)} palette={palette} size={128} />
        </span>
      ))}
    </span>
  )
}
