export function download(file: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = file
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export async function readText(file: File, max = 30 * 1024 * 1024) {
  if (file.size > max) throw Error('文件过大')
  return (await file.text()).replace(/^\uFEFF/, '')
}
export const json = (value: unknown) => JSON.stringify(value, null, 2)
