import sharp from 'sharp'
import { colors, iconPixels } from '../lib/pixels'
const { width, height, paths } = iconPixels('seed')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" shape-rendering="crispEdges"><rect width="30" height="30" fill="#ffe297"/><g transform="translate(${(30 - width) / 2} ${(30 - height) / 2})">${Object.entries(
  paths,
)
  .map(([key, path]) => `<path fill="${colors[key]}" d="${path}"/>`)
  .join('')}</g></svg>`
for (const size of [180, 192, 512]) {
  await sharp(Buffer.from(svg))
    .resize(size, size, { kernel: 'nearest' })
    .png()
    .toFile('public/icon-' + size + '.png')
}
