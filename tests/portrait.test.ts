import { test } from 'node:test'
import assert from 'node:assert/strict'
import { portraitSprite, readPortrait } from '../lib/portrait'
import { makePrompt, petSchema, starter } from '../lib/pets'
import { dataSchema, initialData } from '../lib/model'

function raster(width: number, height: number, pixel: (x: number, y: number) => number[]) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) data.set(pixel(x, y), 4 * (y * width + x))
  return { data, width, height }
}

test('image conversion clears only connected background and keeps the original available for changes', () => {
  const source = raster(7, 7, (x, y) =>
    x === 0 || x === 6 || y === 0 || y === 6 || (x === 3 && y === 3)
      ? [255, 255, 255, 255]
      : [24, 10, 6, 255],
  )
  const copy = source.data.slice()
  const cut = portraitSprite(source, 32, true)!
  const original = portraitSprite(source, 32, false)!
  const row = cut.frames[0][16]
  assert.equal(cut.palette[row[1]], '#180a06')
  assert.equal(cut.palette[row[16]], '#ffffff')
  assert.equal(original.palette[original.frames[0][16][1]], '#ffffff')
  assert.deepEqual(source.data, copy)
  assert.equal(Object.keys(cut.palette).length, 2)
})

test('transparent margins are cropped, non-square proportions retained, empty images rejected', () => {
  const source = raster(24, 24, (x, y) => [
    80,
    25,
    16,
    x >= 2 && x < 22 && y >= 5 && y < 15 ? 255 : 0,
  ])
  const frame = portraitSprite(source, 32, true)!.frames[0]
  assert.equal(frame.filter((row) => /[^.]/.test(row)).length, 15)
  assert.equal(frame[16].replaceAll('.', '').length, 30)
  assert.equal(
    portraitSprite(
      raster(10, 10, () => [0, 0, 0, 0]),
      32,
      true,
    ),
    undefined,
  )
  assert.equal(
    portraitSprite(
      raster(10, 10, () => [220, 220, 220, 255]),
      32,
      true,
    ),
    undefined,
  )
})

test('photos fit the palette and round-trip through version 1 backups at every resolution', () => {
  const source = raster(128, 128, (x, y) => [x * 2, y * 2, x + y, 255])
  for (const size of [24, 32, 48] as const) {
    const sprite = portraitSprite(source, size, true)!
    assert.equal(Object.keys(sprite.palette).length, 62)
    assert.equal(sprite.frames[0].length, size)
    assert.equal(sprite.frames[0][0].length, size)
    const pet = petSchema.parse({ ...starter, sprite })
    const journal = initialData('2026-12-17')
    journal.pets.push(pet)
    assert.deepEqual(dataSchema.parse(JSON.parse(JSON.stringify(journal))).pets.at(-1), pet)
  }
})

test('rejects oversized files and unsupported types before decoding', async () => {
  await assert.rejects(
    readPortrait(new File(['<svg/>'], 'portrait.svg', { type: 'image/svg+xml' })),
    /PNG/,
  )
  await assert.rejects(readPortrait({ size: 12 * 1024 * 1024 + 1 } as File), /12 MB/)
})

test('prompts include the reference only in image mode and use importable examples', () => {
  const sprite = portraitSprite(
    raster(8, 8, () => [10, 20, 32, 255]),
    24,
    false,
  )!
  const ref = { ...starter, name: '小豆苗', sprite }
  const prompt = makePrompt('只动耳朵', 'image', ref)
  assert.match(prompt, /只动耳朵/)
  assert.match(prompt, /小豆苗/)
  assert.ok(prompt.includes(JSON.stringify(sprite)))
  assert.match(makePrompt('', 'image'), /先让我上传/)
  for (const mode of ['template', 'custom', 'image'] as const) {
    const text = makePrompt('', mode, ref)
    if (mode !== 'image') assert.ok(!text.includes(ref.name))
    const rows = text.split('\n').filter((row) => row.startsWith('{'))
    assert.equal(rows.length, mode === 'image' ? 2 : 1)
    for (const row of rows) {
      const parsed = petSchema.parse(JSON.parse(row))
      assert.equal(!!parsed.sprite, mode !== 'template')
    }
  }
})
