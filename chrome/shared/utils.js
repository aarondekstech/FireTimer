/* global globalThis */
const FireTimerUtils = (() => {
  function generateId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID()
    }
    return `ft-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
  }

  function parseTimestamp(value) {
    if (value == null || value === '') return null
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date
  }

  function formatDuration(totalSeconds) {
    const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0))
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  function formatCompactDuration(totalSeconds) {
    const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0))
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    if (hours > 0) {
      return `${hours}h${String(minutes).padStart(2, '0')}`
    }
    return `${minutes}m`
  }

  function formatTimeLocal(dateInput) {
    const date = parseTimestamp(dateInput)
    if (!date) return '—'
    return date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  function formatDateLocal(dateInput) {
    const date = parseTimestamp(dateInput)
    if (!date) return 'Unknown date'
    return date.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  function formatDateShort(dateInput) {
    const date = parseTimestamp(dateInput)
    if (!date) return ''
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  }

  function toDateKey(dateInput) {
    const date = parseTimestamp(dateInput)
    if (!date) return 'unknown'
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  function getStartOfDay(dateInput = new Date()) {
    const date = new Date(dateInput)
    date.setHours(0, 0, 0, 0)
    return date
  }

  function getStartOfWeek(dateInput = new Date()) {
    const date = getStartOfDay(dateInput)
    const day = date.getDay()
    const diff = day === 0 ? 6 : day - 1
    date.setDate(date.getDate() - diff)
    return date
  }

  function getElapsedSeconds(startedAt, now = new Date()) {
    const start = parseTimestamp(startedAt)
    if (!start) return 0
    return Math.max(0, Math.floor((now.getTime() - start.getTime()) / 1000))
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  function escapeCsvField(value) {
    const text = String(value ?? '')
    if (/[",\r\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`
    }
    return text
  }

  function sumEntryDurations(entries) {
    return entries.reduce((total, entry) => total + (Number(entry.durationSeconds) || 0), 0)
  }

  function groupEntriesByDate(entries) {
    const groups = new Map()
    const sorted = [...entries].sort((a, b) => {
      return new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    })

    for (const entry of sorted) {
      const key = toDateKey(entry.startedAt)
      if (!groups.has(key)) {
        groups.set(key, [])
      }
      groups.get(key).push(entry)
    }

    return groups
  }

  return {
    generateId,
    parseTimestamp,
    formatDuration,
    formatCompactDuration,
    formatTimeLocal,
    formatDateLocal,
    formatDateShort,
    toDateKey,
    getStartOfDay,
    getStartOfWeek,
    getElapsedSeconds,
    escapeHtml,
    escapeCsvField,
    sumEntryDurations,
    groupEntriesByDate
  }
})()

if (typeof globalThis !== 'undefined') {
  globalThis.FireTimerUtils = FireTimerUtils
}
