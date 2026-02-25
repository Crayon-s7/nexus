import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

import { POST } from './route'

describe('/api/chat route', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('messages 非数组或为空时返回 400', async () => {
    const req = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages: [] }),
      headers: { 'Content-Type': 'application/json' },
    })

    const res = await POST(req as never)
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body).toEqual({ error: 'messages 不能为空' })
  })

  it('后端非 2xx 时透传状态码和 detail', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ detail: '无权限' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const req = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
      headers: { 'Content-Type': 'application/json' },
    })

    const res = await POST(req as never)
    const body = await res.json()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(res.status).toBe(401)
    expect(body).toEqual({ error: '无权限' })
  })

  it('后端不可达时返回 502', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('network down'))
    vi.stubGlobal('fetch', fetchMock)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const req = new Request('http://localhost/api/chat', {
      method: 'POST',
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hello' }] }),
      headers: { 'Content-Type': 'application/json' },
    })

    const res = await POST(req as never)
    const body = await res.json()

    expect(res.status).toBe(502)
    expect(body.error).toContain('无法连接 Nexus 后端')
    expect(errorSpy).toHaveBeenCalled()
  })
})
