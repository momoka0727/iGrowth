import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const paths = (await readdir('out', { recursive: true }))
  .filter(
    (path) =>
      /\.(?:js|css|woff2?|png|webp|ico|webmanifest|svg|html)$/.test(path) &&
      !['sw.js', '404.html', '_not-found.html'].includes(path),
  )
  .sort()
const hash = createHash('sha256')
const worker = await readFile('scripts/worker.js', 'utf8')
for (const file of await Promise.all(paths.map((path) => readFile('out/' + path))))
  hash.update(file)
const version = hash.update(worker).digest('hex').slice(0, 16)
const urls = paths.map((path) => (path === 'index.html' ? '/' : '/' + path))
await writeFile(
  'out/sw.js',
  'const VERSION = "igrowth-' + version + '", ASSETS = ' + JSON.stringify(urls) + ';\n' + worker,
)
console.log('Offline cache:', version, urls.length, 'files')
