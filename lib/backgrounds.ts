export const backgrounds = {
  meadow: { name: '草地小屋', src: '/meadow.png' },
  coast: { name: '海边灯塔', src: '/backgrounds/coast.webp' },
  sakura: { name: '樱花列车', src: '/backgrounds/sakura.webp' },
  study: { name: '雨天书房', src: '/backgrounds/study.webp' },
  skyport: { name: '云端之城', src: '/backgrounds/skyport.webp' },
  aurora: { name: '极光雪夜', src: '/backgrounds/aurora.webp' },
}

export type Background = keyof typeof backgrounds
export const backgroundIds = Object.keys(backgrounds) as Background[]

export function backgroundStyle(id: Background) {
  return { backgroundImage: `url("${backgrounds[id].src}")` }
}
