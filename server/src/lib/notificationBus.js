const subscribers = new Map()

export function addNotificationClient(userId, res) {
  if (!subscribers.has(userId)) {
    subscribers.set(userId, new Set())
  }
  subscribers.get(userId).add(res)
}

export function removeNotificationClient(userId, res) {
  const set = subscribers.get(userId)
  if (!set) return
  set.delete(res)
  if (set.size === 0) subscribers.delete(userId)
}

export function sendNotification(userId, payload) {
  const set = subscribers.get(userId)
  if (!set) return
  const event = `event: notification\ndata: ${JSON.stringify(payload)}\n\n`
  for (const res of set) {
    try {
      res.write(event)
    } catch {
      // Ignore broken SSE connections; cleanup happens on close.
    }
  }
}
