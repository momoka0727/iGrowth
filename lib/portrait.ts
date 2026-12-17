import type { Pet } from './pets'

type Raster = Pick<ImageData, 'width' | 'height' | 'data'>
type RGB = [number, number, number]
const symbols = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

export async function readPortrait(file: File) {
  if (file.size > 12 * 1024 * 1024) throw Error('请使用 12 MB 以内的图片。')
  if (!/^image\/(png|jpeg|webp|heic|heif)$/i.test(file.type))
    throw Error('请选择 PNG、JPEG、WebP 或设备支持的 HEIC 图片。')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, 384 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return ctx.getImageData(0, 0, canvas.width, canvas.height)
  } catch {
    throw Error('图片解码失败，请转为 PNG 或 JPEG 再试。')
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Only erase a near-uniform background connected to the edges. White eyes
// and other enclosed areas of the same colour must remain visible.
function clearEdges({ width, height, data }: Raster) {
  const corners = [0, width - 1, width * (height - 1), width * height - 1]
  const similar = (i: number, j: number) =>
    data[4 * i + 3] >= 128 &&
    Math.abs(data[4 * i] - data[4 * j]) <= 30 &&
    Math.abs(data[4 * i + 1] - data[4 * j + 1]) <= 30 &&
    Math.abs(data[4 * i + 2] - data[4 * j + 2]) <= 30
  const bg = corners.find(
    (i) => data[4 * i + 3] >= 128 && corners.filter((j) => similar(j, i)).length >= 3,
  )
  if (bg === undefined) return
  const queue: number[] = []
  const visit = (i: number) => {
    if (!similar(i, bg)) return
    data[4 * i + 3] = 0
    queue.push(i)
  }
  for (let x = 0; x < width; x++) {
    visit(x)
    visit((height - 1) * width + x)
  }
  for (let y = 0; y < height; y++) {
    visit(y * width)
    visit((y + 1) * width - 1)
  }
  while (queue.length) {
    const i = queue.pop()!
    if (i % width) visit(i - 1)
    if ((i + 1) % width) visit(i + 1)
    if (i >= width) visit(i - width)
    if (i + width < width * height) visit(i + width)
  }
}

// Median cut keeps the source colours exact for small pixel-art palettes
// and fits photos into the character document's single-character alphabet.
function quantize(pixels: RGB[]) {
  function bucket(colors: RGB[]) {
    const spans = [0, 1, 2].map((k) => {
      const values = colors.map((c) => c[k])
      return Math.max(...values) - Math.min(...values)
    })
    const range = Math.max(...spans)
    return { colors, range, channel: spans.indexOf(range) }
  }
  const groups = [bucket(pixels)]
  while (groups.length < symbols.length) {
    const widest = groups.reduce((a, b) => (a.range > b.range ? a : b))
    if (!widest.range) break
    const { colors, channel } = widest
    colors.sort((a, b) => a[channel] - b[channel])
    const mid = Math.floor(colors.length / 2)
    groups.splice(
      groups.indexOf(widest),
      1,
      bucket(colors.slice(0, mid)),
      bucket(colors.slice(mid)),
    )
  }
  const palette: Record<string, string> = {}
  const keys = new Map<RGB, string>()
  groups.forEach(({ colors }, i) => {
    const hex = [0, 1, 2]
      .map((k) =>
        Math.round(colors.reduce((n, c) => n + c[k], 0) / colors.length)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
    palette[symbols[i]] = '#' + hex
    for (const color of colors) keys.set(color, symbols[i])
  })
  return { palette, keys }
}

export function portraitSprite(
  source: Raster,
  size: 24 | 32 | 48,
  removeBackground: boolean,
): Pet['sprite'] {
  const { width, height } = source
  const data = new Uint8ClampedArray(source.data)
  if (removeBackground) clearEdges({ data, width, height })
  let left = width,
    right = -1,
    top = height,
    bottom = -1
  for (let i = 0; i < width * height; i++) {
    if (data[i * 4 + 3] < 128) continue
    const x = i % width,
      y = Math.floor(i / width)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  if (right < 0) return
  // Fit the non-transparent bounds into a square without stretching.
  const w = right - left + 1,
    h = bottom - top + 1
  const scale = (size - 2) / Math.max(w, h)
  const columns = Math.max(1, Math.round(w * scale))
  const rows = Math.max(1, Math.round(h * scale))
  const tones = new Map<number, RGB>()
  const grid = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x): RGB | null => {
      const col = x - Math.floor((size - columns) / 2)
      const row = y - Math.floor((size - rows) / 2)
      if (col < 0 || row < 0 || col >= columns || row >= rows) return null
      const x0 = Math.floor((col * w) / columns)
      const y0 = Math.floor((row * h) / rows)
      const x1 = Math.max(x0 + 1, Math.floor(((col + 1) * w) / columns))
      const y1 = Math.max(y0 + 1, Math.floor(((row + 1) * h) / rows))
      let r = 0,
        g = 0,
        b = 0,
        a = 0
      for (let j = y0; j < y1; j++)
        for (let i = x0; i < x1; i++) {
          const p = ((top + j) * width + left + i) * 4
          const alpha = data[p + 3]
          a += alpha
          r += data[p] * alpha
          g += data[p + 1] * alpha
          b += data[p + 2] * alpha
        }
      if (a < (x1 - x0) * (y1 - y0) * 96) return null
      const color: RGB = [Math.round(r / a), Math.round(g / a), Math.round(b / a)]
      const key = (color[0] << 16) | (color[1] << 8) | color[2]
      if (!tones.has(key)) tones.set(key, color)
      return tones.get(key)!
    }),
  )
  if (!tones.size) return
  const { palette, keys } = quantize(Array.from(tones.values()))
  const frame = grid.map((row) => row.map((c) => (c ? keys.get(c) : '.')).join(''))
  return { palette, frames: [frame] }
}
