import { create } from 'zustand'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  /** Assistant text is stored raw (cue tags included) so history keeps the model in style. */
  raw: string
}

interface ChatState {
  messages: ChatMessage[]
  status: 'idle' | 'streaming'
  error: string | null
  append: (msg: ChatMessage) => void
  updateMessage: (id: string, raw: string) => void
  removeMessage: (id: string) => void
  setStatus: (status: ChatState['status']) => void
  setError: (error: string | null) => void
  clear: () => void
}

let nextId = 0
export const newMessageId = () => `m${Date.now().toString(36)}-${++nextId}`

export const useChat = create<ChatState>()((set) => ({
  messages: [],
  status: 'idle',
  error: null,
  append: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  updateMessage: (id, raw) =>
    set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, raw } : m)) })),
  removeMessage: (id) => set((s) => ({ messages: s.messages.filter((m) => m.id !== id) })),
  setStatus: (status) => set({ status }),
  setError: (error) => set({ error }),
  clear: () => set({ messages: [], error: null, status: 'idle' }),
}))
