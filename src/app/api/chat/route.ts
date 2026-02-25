import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.NEXUS_BACKEND_URL || 'http://127.0.0.1:8000'

export async function POST(req: NextRequest) {
  const { messages } = await req.json()

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json(
      { error: 'messages 不能为空' },
      { status: 400 }
    )
  }

  try {
    const res = await fetch(`${BACKEND_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    })

    const data = await res.json()

    if (!res.ok) {
      return NextResponse.json(
        { error: data.detail || 'AI 请求失败' },
        { status: res.status }
      )
    }

    return NextResponse.json({
      content: data.content ?? '',
    })
  } catch (error) {
    console.error('Nexus backend error:', error)
    return NextResponse.json(
      { error: '无法连接 Nexus 后端，请确认已启动 Python 服务（见 nexus/backend）' },
      { status: 502 }
    )
  }
}
