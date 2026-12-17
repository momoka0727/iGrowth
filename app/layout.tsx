import type { Metadata, Viewport } from 'next'
import '@fontsource/pixelify-sans/latin-700.css'
import '@fontsource/press-start-2p/latin-400.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'iGrowth · 成长手账',
  description: '与像素伙伴一起安排每天的任务，记录你的专注和成长。',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { url: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
    ],
    apple: { url: '/icon-180.png', sizes: '180x180', type: 'image/png' },
  },
  appleWebApp: { capable: true, title: 'iGrowth', statusBarStyle: 'default' },
}
export const viewport: Viewport = {
  themeColor: '#fff9eb',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
