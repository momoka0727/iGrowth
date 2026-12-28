import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makePrompt, petSchema, type PromptMode } from '../lib/pets'
import { dataSchema, initialData } from '../lib/model'

function promptExample(mode: PromptMode) {
  const json = makePrompt('', mode)
    .split('\n')
    .filter((line) => line.startsWith('{'))
  assert.equal(json.length, 1)
  return petSchema.parse(JSON.parse(json[0]))
}

test('the image prompt requests an attachment in the external chat and produces a JSON deliverable', () => {
  const text = makePrompt('保留黄色帽子，轻轻摇尾巴', 'image')
  assert.match(text, /对话中附上/)
  assert.match(text, /没有收到图片/)
  assert.match(text, /多个角色/)
  assert.match(text, /保留黄色帽子，轻轻摇尾巴/)
  assert.match(text, /pet\.json/)
  assert.doesNotMatch(text, /本机生成|草稿点阵|data:image/)
  for (const mode of ['custom', 'template'] as const) {
    assert.doesNotMatch(makePrompt('', mode), /附上|补发|参考图/)
  }
})

test('prompt examples import as animated sprites or built-in templates', () => {
  for (const mode of ['image', 'custom'] as const) {
    const pet = promptExample(mode)
    assert.ok(pet.sprite)
    assert.ok(pet.sprite.frames.length >= 2)
    assert.notDeepEqual(pet.sprite.frames[0], pet.sprite.frames[1])
  }
  assert.equal(promptExample('template').sprite, undefined)
})

test('both single-frame companions from earlier versions and animated ones survive backup restore', () => {
  const animated = promptExample('image')
  const { palette, frames } = animated.sprite!
  const single = { ...animated, name: '小芽', sprite: { palette, frames: [frames[0]] } }
  const journal = { ...initialData('2026-12-18'), pets: [single, animated], homePets: [0, 1] }
  assert.deepEqual(dataSchema.parse(JSON.parse(JSON.stringify(journal))), journal)
})
