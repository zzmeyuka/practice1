/**
 * Lightweight structured-ish logging wrapper.
 * In production we would ship logs to Winston + ELK/Datadog; Express already uses Morgan for HTTP.
 */
const PREFIX = '[codecraft-keden]'

export function logInfo(message, meta = {}) {
  console.log(`${PREFIX} INFO`, message, Object.keys(meta).length ? meta : '')
}

export function logWarn(message, meta = {}) {
  console.warn(`${PREFIX} WARN`, message, Object.keys(meta).length ? meta : '')
}

export function logError(message, err, meta = {}) {
  console.error(`${PREFIX} ERROR`, message, err?.message || err, meta)
}
