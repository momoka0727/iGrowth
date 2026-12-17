import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'
import { colors, iconPixels } from '../lib/pixels'

const { width, height, paths } = iconPixels('seed')
const pixels = Object.entries(paths)
  .map(([key, path]) => `<path fill="${colors[key]}" d="${path}"/>`)
  .join('')

function sprout(canvas: number, background = '') {
  const x = (canvas - width) / 2
  const y = (canvas - height) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas}" height="${canvas}" viewBox="0 0 ${canvas} ${canvas}" shape-rendering="crispEdges">${background}<g transform="translate(${x} ${y})">${pixels}</g></svg>`
}

const cream = '<rect width="100%" height="100%" fill="#fff9eb"/>'
for (const [file, size, canvas] of [
  ['icon-180', 180, 24],
  ['icon-192', 192, 24],
  ['icon-512', 512, 24],
  // Keep every corner of the tree within the central maskable safe circle.
  ['maskable-512', 512, 32],
] as const) {
  await sharp(Buffer.from(sprout(canvas, cream)))
    .resize(size, size, { kernel: 'nearest' })
    .png()
    .toFile('public/' + file + '.png')
}

const favicon = sprout(20)
await writeFile('public/favicon.svg', favicon + '\n')
// ICO directory followed by one embedded 32-bit PNG per display size.
const sizes = [16, 32, 48]
const images = await Promise.all(
  sizes.map((size) =>
    sharp(Buffer.from(favicon))
      .resize(size, size, { kernel: 'nearest' })
      .ensureAlpha()
      .png()
      .toBuffer(),
  ),
)
const header = Buffer.alloc(6 + 16 * sizes.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = header.length
images.forEach((image, i) => {
  const entry = 6 + i * 16
  header[entry] = header[entry + 1] = sizes[i]
  header.writeUInt16LE(1, entry + 4)
  header.writeUInt16LE(32, entry + 6)
  header.writeUInt32LE(image.length, entry + 8)
  header.writeUInt32LE(offset, entry + 12)
  offset += image.length
})
await writeFile('public/favicon.ico', Buffer.concat([header, ...images]))
