import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useChat } from '@/hooks/useChat'

describe('useChat', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('发送成功后追加 assistant 消息', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ content: '你好，我是 Nexus' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useChat())

    act(() => {
      result.current.setInput('帮我看下目录')
    })

    await act(async () => {
      await result.current.sendMessage()
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(result.current.messages).toEqual([
      { role: 'user', content: '帮我看下目录' },
      { role: 'assistant', content: '你好，我是 Nexus' },
    ])
    expect(result.current.input).toBe('')
    expect(result.current.loading).toBe(false)
  })

  it('后端失败时不追加 assistant 消息', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'AI 请求失败' }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const { result } = renderHook(() => useChat())

    act(() => {
      result.current.setInput('test')
    })

    await act(async () => {
      await result.current.sendMessage()
    })

    expect(result.current.messages).toEqual([{ role: 'user', content: 'test' }])
    expect(result.current.loading).toBe(false)
    expect(errorSpy).toHaveBeenCalled()
  })
})
