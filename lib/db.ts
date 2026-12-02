// In-memory chat history (Vercel has no writable disk). History resets when the server instance restarts.
export interface ChatMessageRecord {
  id: string
  session_id: string
  sender: "user" | "bot"
  text: string
  created_at: number
}

const store = new Map<string, ChatMessageRecord[]>()

export function saveMessage(params: { id: string; sessionId: string; sender: "user" | "bot"; text: string; createdAt: number }) {
  const list = store.get(params.sessionId) ?? []
  list.push({ id: params.id, session_id: params.sessionId, sender: params.sender, text: params.text, created_at: params.createdAt })
  store.set(params.sessionId, list.slice(-50))
  if (store.size > 500) store.delete(store.keys().next().value as string)
}

export function getSessionMessages(sessionId: string): ChatMessageRecord[] {
  return store.get(sessionId) ?? []
}

export function getRecentHistory(sessionId: string, limit = 10): { role: "user" | "assistant"; content: string }[] {
  return getSessionMessages(sessionId)
    .slice(-limit)
    .map((r) => ({ role: r.sender === "user" ? ("user" as const) : ("assistant" as const), content: r.text }))
}

export function clearSessionMessages(sessionId: string) {
  store.delete(sessionId)
}
