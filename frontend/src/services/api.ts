import axios from 'axios'
import type { MessageRequest, MessageResponse } from './types'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

export async function sendMessage(req: MessageRequest): Promise<MessageResponse> {
  const { data } = await api.post<MessageResponse>('/message', req)
  return data
}
