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

export type PromptMode = 'image' | 'custom' | 'template'
function imageBrief(reference?: Pet) {
  const intro =
    '以我上传的角色图片为主要参考，生成适用于 iGrowth 成长手账的像素伙伴。先辨认主角的轮廓、头身比、发型或耳朵、脸部表情、服装、配饰与标志性配色。保留最有辨识度的细节，去掉场景、文字、边框和路人，简化成清晰可爱的像素形象。不要擅自改成猫或兔。'
  if (!reference?.sprite) return intro + '若没有收到角色图片，请先让我上传再继续。'
  const { version, name, idle, happy, focus, sprite } = reference
  return `${intro}
下面是我在本机生成的角色草稿。若未附原图，请直接参考草稿点阵。保留名字和台词，修整轮廓与配色并补充动作。
${JSON.stringify({ version, name, idle, happy, focus, sprite })}`
}

export function makePrompt(idea: string, mode: PromptMode, reference?: Pet) {
  const brief = idea.trim() || '请按形象设计一个有个性、会鼓励我学习的伙伴。'
  const intro =
    mode === 'image' ? imageBrief(reference) : '请为我的 iGrowth 成长手账设计一位原创像素伙伴。'
  const common = `${intro}
我的要求：${brief}
交付可下载的 UTF-8 文件 pet.json。若无法生成文件，只输出一个严格的 JSON 对象，不要代码围栏、注释、解释或图片链接。
version 固定为数字 1。name 是 1 到 12 字的昵称。idle、happy、focus 分别是平时问候、完成任务时庆祝、专注时陪伴的中文台词，各 1 到 18 字，语气要符合角色性格。`
  if (mode === 'template')
    return `${common}
使用内置模板，shape 只能是 cat 或 rabbit。用 #RRGGBB 定义毛色 coat 和围巾颜色 scarf。请按以下字段替换示例内容，不要添加 sprite。
${JSON.stringify(starter)}`
  return `${common}
除上述字段外，必须提供 sprite 对象。不要用模板替代自定义点阵。以下是一个最小的格式示例，不要照抄图案：
{"version":1,"name":"豆豆","idle":"你好呀","happy":"太棒了","focus":"陪你安静一会","sprite":{"palette":{"A":"#50362D","B":"#FFF0DE"},"frames":[["...AA...","..ABBA..",".ABBBBA.","ABBBBBBA","ABABBABA",".ABBBBA.","..ABBA..","...AA..."]]}}
1. sprite.palette 的键只能是单个英文字母或数字，区分大小写，值为 #RRGGBB。用英文句点 . 表示透明，不要把它写入 palette。建议用 8 到 16 色，区分轮廓、亮面和暗面。
2. sprite.frames 是帧数组。建议绘制 24×24 或 32×32 的正方形点阵，每帧为等宽字符串数组，宽高均须在 8 到 48 之间。人物居中，轮廓完整，四周留透明边距。
3. 做 2 到 4 帧可循环的待机动作，例如眨眼、耳朵轻动或衣摆摆动。每帧约 0.36 秒，保持脚底、重心与画布固定，避免整体跳动。
4. 输出前请用代码或逐行校验 JSON 可解析、各帧尺寸完全相同、每行字符数正确、无空帧、无空格、所有非透明字符都已在 palette 定义。如有错误先修复。`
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
