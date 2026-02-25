/**
 * Skill 详情 API 路由
 *
 * 处理单个 Skill 的获取和删除
 */

import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000'

/**
 * 获取单个 Skill 详情
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const res = await fetch(`${BACKEND_URL}/skills/${id}`)
    const data = await res.json()

    if (!res.ok) {
      return NextResponse.json(
        { error: data.detail || 'Skill not found' },
        { status: res.status },
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json(
      { error: 'Backend connection failed' },
      { status: 503 },
    )
  }
}

/**
 * 删除 Skill（仅自定义 Skill）
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const res = await fetch(`${BACKEND_URL}/skills/${id}`, {
      method: 'DELETE',
    })

    if (!res.ok) {
      const data = await res.json()
      return NextResponse.json(
        { error: data.detail || 'Failed to delete skill' },
        { status: res.status },
      )
    }

    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Backend connection failed' },
      { status: 503 },
    )
  }
}
