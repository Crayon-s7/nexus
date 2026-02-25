import { useState } from 'react'

import { requestAssistantReply } from '@/lib/chat-api'
import { Message } from '@/types/chat'

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const sendMessage = async () => {
    if (!input.trim() || loading) return

    const userMessage: Message = { role: 'user', content: input }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)

    try {
      const content = await requestAssistantReply(nextMessages)
      if (content) {
        setMessages([...nextMessages, { role: 'assistant', content }])
      }
    } catch (error) {
      console.error('发送失败:', error)
    } finally {
      setLoading(false)
    }
  }

  return {
    messages,
    input,
    loading,
    setInput,
    sendMessage,
  }
}
