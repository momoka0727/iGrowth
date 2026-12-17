import { z } from 'zod'
const hex = z.string().regex(/^#[0-9a-f]{6}$/i)
const phrase = z.string().trim().min(1).max(22)
const sprite = z
  .object({
    palette: z.record(z.string().regex(/^[a-zA-Z0-9]$/), hex),
    frames: z
      .array(
        z
          .array(
            z
              .string()
              .min(8)
              .max(48)
              .regex(/^[A-Za-z0-9.]+$/),
          )
          .min(8)
          .max(48),
      )
      .min(1)
      .max(6),
  })
  .refine(({ palette, frames }) =>
    frames.every(
      (frame) =>
        frame.length === frames[0].length &&
        frame.some((row) => /[^.]/.test(row)) &&
        frame.every(
          (row) =>
            row.length === frames[0][0].length &&
            Array.from(row).every((c) => c === '.' || c in palette),
        ),
    ),
  )
export const petSchema = z.object({
  version: z.literal(1),
  name: z.string().trim().min(1).max(12),
  shape: z.enum(['cat', 'rabbit']).default('cat'),
  coat: hex.default('#fff9e7'),
  scarf: hex.default('#74bb54'),
  idle: phrase,
  happy: phrase,
  focus: phrase,
  sprite: sprite.optional(),
})
export type Pet = z.infer<typeof petSchema>
export const starter: Pet = {
  version: 1,
  name: '麦芽',
  shape: 'cat',
  coat: '#fff9e7',
  scarf: '#79c650',
  idle: '今天也一起加油吧！',
  happy: '又前进了一小步！',
  focus: '我陪你一起专注呀',
}
export const bunny: Pet = {
  version: 1,
  name: '桃桃',
  shape: 'rabbit',
  coat: '#fff3f7',
  scarf: '#ff9197',
  idle: '慢慢来，也很棒呀！',
  happy: '送你一朵小花！',
  focus: '安静地陪着你～',
}

export function makePrompt(idea: string, custom: boolean) {
  return `请为我的 iGrowth 成长手账设计一只原创像素伙伴。${idea.trim() || '请自由设计它的形象和性格。'}
输出一份可下载的 UTF-8 JSON 文件，文件名为 pet.json。若不能生成文件，仅回复严格 JSON 对象，无 Markdown 或注释。格式示例
${JSON.stringify(starter)}
version 固定为数字 1。name 是不超过 12 字的昵称。idle、happy、focus 分别是平时、完成任务、专注时的中文台词，每句不超过 14 字，温暖简短。shape 选择 cat 或 rabbit。coat 是毛色，scarf 是围巾色，颜色用 #RRGGBB。
${custom ? '另加 sprite 字段，覆盖模板外观，结构为 {"palette":{"A":"#50362D","B":"#FFF0DE"},"frames":[["...AA...","..ABBA..",".ABBBBA.","ABBBBBBA","ABABBABA",".ABBBBA.","..ABBA..","...AA..."]]}。请重新设计成有轮廓、表情和高光的可爱正面全身角色，使用 16×16 至 32×32 的点阵，2 到 4 帧待机和眨眼动画。每帧为等宽字符串数组，所有帧尺寸相同，以点号表示透明，每个颜色仅用单个英文字母或数字表示并在 palette 中定义，别忘记检查行宽和帧高。' : '使用内置像素模板，保持字段与示例一致。'}`
}

// Two interchangeable heads share a body. The eyes and the tip of the tail
// animate separately so imported palette changes carry through every pose.
const cat = `
...............####.............
.........####.#lllg#............
........#lllg#llggg#............
........#gggg#ggg##.............
.........###g#g##...............
............#g#.................
.....###....#g#.....###.........
....#CCC##..###...##CCC#........
....#CPPCC########CCPPC#........
....#CPPPCCCCCCCCCCPPPC#........
...#CCPPCCCCCCCCCCCCPPCC#.......
...#CCPCCCCCCCCCCCCCCPCC#.......`
const rabbit = `
......####........####..........
.....#CCCC#......#CCCC#.........
.....#CPPC#......#CPPC#.........
.....#CPPC#......#CPPC#.........
.....#CPPC#......#CPPC#.........
.....#CPPC#......#CPPC#.........
.....#CPPC#......#CPPC#.........
.....#CPPC########CPPC#.........
.....#CPCCCCCCCCCCCCPC#.........
....#CCCCCCCCCCCCCCCCCC#........
...#CCCCCCCCCCCCCCCCCCCC#.......
...#CCCCCCCCCCCCCCCCCCCC#.......`
const body = `
..#CCCCCCCCCCCCCCCCCCCCCC#......
..#CCCCCCCCCCCCCCCCCCCCCC#......
..#CCCCCEeCCCCCCCCEeCCCCC#......
.#CCCCCCEECCCCCCCCEECCCCCC#.....
.#CCCCCCEECCC##CCCEECCCCCC#.....
.#CCCPPPCCChChhChCCCPPPCCC#.....
.#CCCPPPCCCChCChCCCCPPPCCC#.....
..#CCCCCCCCCCCCCCCCCCCCCC#......
...##CCCCCCCCCCCCCCCCCC##.......
.....##SSSSSSSSSSSSSS##....TTT..
.....#SddSSSSYYYSSSddS#...TCCCT.
....#CC##dddYyYyYdd##CC#.TCCCCT.
....#CCC#CCCYYYYYCC#CCC#TCCCCT..
....#CCC#CCCCyyyCCC#CCC#CCCCT...
....#CC#CCCCCCCCCCCC#CC#CCCT....
.....##CCCCCCCCCCCCCC##CCCT.....
.....#CCCCCCCCCCCCCCCC#TTT......
.....#CCCCC######CCCCC#.........
......#####......#####..........`
export function petFrames(pet: Pet) {
  if (pet.sprite) return pet.sprite
  const palette = {
    C: pet.coat,
    S: pet.scarf,
    d: shade(pet.scarf),
    Y: '#ffcb33',
    y: '#a85c21',
    l: '#c5ed61',
    g: '#75bc3e',
    P: '#ffaaa3',
    '#': '#442e29',
    T: '#442e29',
    E: '#372629',
    e: '#fffefa',
    h: '#61352a',
  }
  const rows = ((pet.shape === 'cat' ? cat : rabbit).trim() + '\n' + body.trim()).split('\n')
  const idle = rows.map((r, i) =>
    pet.shape === 'rabbit' ? r.slice(0, i < 21 ? 28 : i < 27 ? 24 : 23).padEnd(28, '.') : r,
  )
  const blink = idle.map((r, i) => (i === 15 ? r.replaceAll('EE', '##') : r.replace(/[Ee]/g, 'C')))
  return { palette, frames: [idle, blink] }
}
function shade(hex: string) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.floor(parseInt(hex.slice(i, i + 2), 16) * 0.72)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
