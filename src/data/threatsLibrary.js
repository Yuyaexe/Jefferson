/** Biblioteca local de ameaças / NPCs reutilizáveis. */

export const THREATS_KEY = 'rpg-maestro-threats'

export function loadThreats() {
  try {
    const raw = localStorage.getItem(THREATS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveThreats(list) {
  try {
    localStorage.setItem(THREATS_KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

export function upsertThreat(threat) {
  const list = loadThreats()
  const id = threat.id || `threat_${Date.now().toString(36)}`
  const entry = {
    id,
    name: threat.name || 'Ameaça',
    vidaMax: Number(threat.vidaMax) || 20,
    sanMax: Number(threat.sanMax) || 0,
    peMax: Number(threat.peMax) || 0,
    notes: threat.notes || '',
    updatedAt: new Date().toISOString()
  }
  const idx = list.findIndex((t) => t.id === id)
  if (idx >= 0) list[idx] = entry
  else list.push(entry)
  saveThreats(list)
  return entry
}

export function removeThreat(id) {
  const next = loadThreats().filter((t) => t.id !== id)
  saveThreats(next)
  return next
}

export function exportChatLogJson(chatLog = []) {
  return JSON.stringify(
    {
      version: 1,
      type: 'rpg-maestro-chat',
      exportedAt: new Date().toISOString(),
      messages: chatLog
    },
    null,
    2
  )
}

export function downloadChatLog(chatLog = []) {
  const blob = new Blob([exportChatLogJson(chatLog)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `chat-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}
