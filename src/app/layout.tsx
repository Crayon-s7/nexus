import './globals.css'

import { ThemeProvider } from '@/contexts/ThemeContext'

export const metadata = {
  title: 'Nexus',
  description: '智能电脑助手',
}

/**
 * 在首屏渲染前从 localStorage 恢复主题，避免闪烁
 */
function ThemeScript() {
  const script = `
    (function() {
      var key = 'nexus-theme';
      var stored = localStorage.getItem(key);
      if (stored === 'light' || stored === 'dark') {
        document.documentElement.setAttribute('data-theme', stored);
      } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.setAttribute('data-theme', 'light');
      }
    })();
  `
  return <script dangerouslySetInnerHTML={{ __html: script }} />
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
