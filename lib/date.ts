export const two = (n: number) => String(n).padStart(2, '0')
export const localDay = (d = new Date()) =>
  [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join('-')
export const dateAt = (day: string, time = '12:00') => new Date(day + 'T' + time + ':00')
export function shift(day: string, offset: number) {
  const d = dateAt(day)
  d.setDate(d.getDate() + offset)
  return localDay(d)
}
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
}
export const weekday = (day: string) => '星期' + '日一二三四五六'[dateAt(day).getDay()]
export function dateLabel(day: string, year = false) {
  const [y, m, d] = day.split('-')
  return (year ? y + '年' : '') + Number(m) + '月' + Number(d) + '日'
}
export const timeLabel = (d: Date) => two(d.getHours()) + ':' + two(d.getMinutes())
export const mins = (n: number) =>
  n >= 60 ? Math.floor(n / 60) + ' 小时' + (n % 60 ? ' ' + (n % 60) + ' 分钟' : '') : n + ' 分钟'
export const clock = (seconds: number) => two(Math.floor(seconds / 60)) + ':' + two(seconds % 60)
export function monthGrid(day: string) {
  const start = day.slice(0, 7) + '-01'
  const first = (dateAt(start).getDay() + 6) % 7
  const end = dateAt(start)
  end.setMonth(end.getMonth() + 1, 0)
  return Array.from({ length: Math.ceil((first + end.getDate()) / 7) * 7 }, (_, i) =>
    shift(start, i - first),
  )
}
