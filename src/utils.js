export function fmtDate(d) {
  if (!d) return '—'
  const [y, m, day] = d.split('-')
  return `${day}.${m}.${y}`
}

export function isCurrentlyActive(start, end) {
  const today = new Date().toISOString().slice(0, 10)
  return start <= today && today <= end
}
