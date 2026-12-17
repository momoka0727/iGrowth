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

const imageBrief = `请根据我在这次对话中附上的角色图片，为 iGrowth 成长手账制作一位会动的像素伙伴。最终交付的是可以直接导入应用的 pet.json 文件。
如果没有收到图片，请先让我补发。如果图中有多个角色且我没指明主角，请先问我要哪一位。确认主角后再继续。

先观察主角的轮廓、头身比例、五官、发型或耳朵、服装、配饰和主色。选出最能认出它的两三个特征，在小尺寸下优先保留。例如，发夹的形状、左右位置和颜色应与原图一致。保留角色原本的物种与气质，去掉背景、文字、边框和其他人物。请逐格重绘清晰的像素造型，避免直接缩小整张照片。`

export function makePrompt(idea: string, mode: PromptMode) {
  const intro = mode === 'image' ? imageBrief : '请为我的 iGrowth 成长手账设计一位原创像素伙伴。'
  const brief = idea.trim() || '请为角色取一个好记的昵称，设计符合它性格、能鼓励我学习的台词。'
  const common = `${intro}

我的偏好：${brief}

角色资料
version 固定为数字 1。name 是 1 到 12 字的昵称。idle、happy、focus 分别用于日常问候、完成任务时庆祝、专注时安静陪伴。三句台词都用中文，各 1 到 18 字，语气自然、有角色个性。`
  const delivery = `请交付一个可下载的 UTF-8 文件 pet.json（不超过 128 KB），内容为单个严格的 JSON 对象。若无法提供附件，只回复完整 JSON 原文。不要添加 Markdown 围栏、解释、注释、图片链接或 Base64。`
  if (mode === 'template')
    return `${common}
使用内置模板，shape 只能是 cat 或 rabbit。用 #RRGGBB 定义毛色 coat 和围巾颜色 scarf。请按以下字段替换示例内容，不要添加 sprite。
${JSON.stringify(starter)}

${delivery}`

  return `${common}

像素动画
1. 必须提供 sprite.palette 和 sprite.frames。使用自定义点阵，不要使用 shape、coat、scarf 模板字段。建议 24×24 或 32×32 像素，居中构图，四周留 1 至 2 格透明边距。用清晰轮廓和少量明暗色区分细节。
2. palette 建议用 8 至 16 色。键是单个英文字母或数字，区分大小写，值为 #RRGGBB。英文句点 . 表示透明，不加入色板。
3. frames 是帧数组，每帧为等宽字符串组成的行数组。先画好一帧，再复制并只改动局部像素，做 2 到 4 帧自然循环的动作。每帧约 0.36 秒。可以让眼睛眨一下，或让耳尖、发梢轻摆。保持脚底、主体位置和画布大小固定，避免整张图跳动。

以下小图只演示 JSON 的嵌套结构。请按本次要求重新设计角色和动画。
{"version":1,"name":"豆豆","idle":"你好呀","happy":"太棒了","focus":"陪你安静一会","sprite":{"palette":{"A":"#50362D","B":"#FFF0DE"},"frames":[["...AA...","..ABBA..",".ABBBBA.","ABBBBBBA","ABABBABA",".ABBBBA.","..ABBA..","...AA..."],["...AA...","..ABBA..",".ABBBBA.","ABBBBBBA","ABBBBBBA",".ABBBBA.","..ABBA..","...AA..."]]}}

交付前请优先用代码生成并重新解析文件，校验每帧的宽高都在 8 至 48 之间，每行等长、各帧尺寸相同、每帧都有可见像素，且每一个非透明字符都在色板中定义。不要用空格、省略号或占位符代替实际像素。检查循环播放时的角色辨识度，发现错误先修复。
${delivery}`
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
