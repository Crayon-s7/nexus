'use client'

import { KeyboardEvent, useEffect, useRef } from 'react'
import Link from 'next/link'

import { ThemeToggle } from '@/components/ThemeToggle'
import { useChat } from '@/hooks/useChat'

export default function Chat() {
  const { messages, input, loading, setInput, sendMessage } = useChat()
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* 左侧边栏：参考图风格 */}
      <aside className="flex w-[260px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-panel)]">
        <div className="flex flex-col gap-2 p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              Chats
            </span>
            <span className="flex items-center gap-1.5 text-xs text-[var(--accent)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              Connected
            </span>
          </div>
          <input
            type="search"
            placeholder="Search chats..."
            className="rounded-lg border border-[var(--border)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            readOnly
            aria-label="Search chats"
          />
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 px-2">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)]"
          >
            <span className="text-[var(--text-muted)]">💬</span>
            当前对话
          </Link>
          <Link
            href="/skills"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <span className="text-[var(--text-muted)]">🛠</span>
            管理 Skills
          </Link>
        </nav>

        <div className="border-t border-[var(--border)] p-3">
          <ThemeToggle />
        </div>
      </aside>

      {/* 主聊天区域 */}
      <main className="flex flex-1 flex-col min-w-0">
        <header className="shrink-0 border-b border-[var(--border)] bg-[var(--bg-panel)] px-4 py-3">
          <h1 className="text-base font-semibold text-[var(--text-primary)]">
            你好
          </h1>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-4xl mb-4">👋</p>
              <p className="text-lg text-[var(--text-primary)]">你好，我是 Nexus</p>
              <p className="text-sm text-[var(--text-muted)] mt-1">
                试着告诉我你想做什么
              </p>
            </div>
          )}

          <div className="mx-auto max-w-2xl space-y-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] rounded-xl px-4 py-2.5 ${
                    msg.role === 'user'
                      ? 'bg-[var(--user-bubble)] text-white'
                      : 'bg-[var(--assistant-bubble)] text-[var(--text-primary)] border border-[var(--border)]'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-xl bg-[var(--assistant-bubble)] border border-[var(--border)] px-4 py-2.5">
                  <p className="text-sm text-[var(--text-muted)]">思考中...</p>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="shrink-0 border-t border-[var(--border)] bg-[var(--bg-panel)] p-4">
          <div className="mx-auto flex max-w-2xl gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Nexus..."
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg-input)] px-4 py-2.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="button"
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              title="发送"
            >
              <SendIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

function SendIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
      />
    </svg>
  )
}
