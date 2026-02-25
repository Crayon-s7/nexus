/**
 * Skill API 路由
 *
 * 处理 Skill 的增删改查操作，代理到后端 FastAPI 服务
 */

import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000'

/**
 * 获取所有 Skill 列表
 */
export async function GET() {
  try {
    const res = await fetch(`${BACKEND_URL}/skills`)
    const data = await res.json()

    if (!res.ok) {
      return NextResponse.json(
        { error: data.detail || 'Failed to fetch skills' },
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
 * 添加新 Skill（AgentSkill 或 MCP）
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // 根据请求体判断类型
    const endpoint = body.skillDir
      ? '/skills/agentskill'
      : '/skills/mcp'

    const res = await fetch(`${BACKEND_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const data = await res.json()

    if (!res.ok) {
      return NextResponse.json(
        { error: data.detail || 'Failed to create skill' },
        { status: res.status },
      )
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Backend connection failed' },
      { status: 503 },
    )
  }
}
