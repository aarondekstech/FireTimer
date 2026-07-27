/* global FireTimerConstants, FireTimerUtils, globalThis */
const FireTimerStorage = (() => {
  const { STORAGE_KEY, WORK_CATEGORIES } = FireTimerConstants
  const { generateId, parseTimestamp } = FireTimerUtils

  const DEFAULT_DATA = {
    activeTimer: null,
    entries: []
  }

  function isValidCategory(category) {
    return WORK_CATEGORIES.includes(category)
  }

  function isValidActiveTimer(timer) {
    if (!timer || typeof timer !== 'object') return false
    if (typeof timer.id !== 'string' || !timer.id) return false
    if (!isValidCategory(timer.category)) return false
    if (typeof timer.description !== 'string' || !timer.description.trim()) return false
    if (!parseTimestamp(timer.startedAt)) return false
    return true
  }

  function isValidEntry(entry) {
    if (!entry || typeof entry !== 'object') return false
    if (typeof entry.id !== 'string' || !entry.id) return false
    if (!isValidCategory(entry.category)) return false
    if (typeof entry.description !== 'string') return false
    if (!parseTimestamp(entry.startedAt)) return false
    if (!parseTimestamp(entry.endedAt)) return false
    if (!Number.isFinite(Number(entry.durationSeconds)) || Number(entry.durationSeconds) < 0) return false
    return true
  }

  function normalizeEntry(entry) {
    return {
      id: entry.id,
      category: entry.category,
      description: entry.description.trim(),
      startedAt: new Date(entry.startedAt).toISOString(),
      endedAt: new Date(entry.endedAt).toISOString(),
      durationSeconds: Math.max(0, Math.floor(Number(entry.durationSeconds))),
      createdAt: parseTimestamp(entry.createdAt)
        ? new Date(entry.createdAt).toISOString()
        : new Date(entry.startedAt).toISOString(),
      updatedAt: parseTimestamp(entry.updatedAt)
        ? new Date(entry.updatedAt).toISOString()
        : new Date().toISOString()
    }
  }

  function normalizeActiveTimer(timer) {
    return {
      id: timer.id,
      category: timer.category,
      description: timer.description.trim(),
      startedAt: new Date(timer.startedAt).toISOString()
    }
  }

  function normalizeData(raw) {
    if (!raw || typeof raw !== 'object') {
      return { ...DEFAULT_DATA }
    }

    const entries = Array.isArray(raw.entries)
      ? raw.entries.filter(isValidEntry).map(normalizeEntry)
      : []

    const activeTimer = isValidActiveTimer(raw.activeTimer)
      ? normalizeActiveTimer(raw.activeTimer)
      : null

    return { activeTimer, entries }
  }

  async function getData() {
    const result = await browser.storage.local.get(STORAGE_KEY)
    return normalizeData(result[STORAGE_KEY])
  }

  async function saveData(data) {
    const normalized = normalizeData(data)
    await browser.storage.local.set({ [STORAGE_KEY]: normalized })
    return normalized
  }

  async function startTimer({ category, description }) {
    const trimmedDescription = String(description ?? '').trim()
    if (!isValidCategory(category)) {
      throw new Error('Please select a work category.')
    }
    if (!trimmedDescription) {
      throw new Error('Please enter a description before starting the timer.')
    }

    const data = await getData()
    if (data.activeTimer) {
      throw new Error('A timer is already running. Stop it before starting a new one.')
    }

    const activeTimer = normalizeActiveTimer({
      id: generateId(),
      category,
      description: trimmedDescription,
      startedAt: new Date().toISOString()
    })

    data.activeTimer = activeTimer
    await saveData(data)
    return activeTimer
  }

  async function stopTimer() {
    const data = await getData()
    if (!data.activeTimer) {
      throw new Error('No active timer to stop.')
    }

    const endedAt = new Date()
    const startedAt = new Date(data.activeTimer.startedAt)
    const durationSeconds = Math.max(
      0,
      Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000)
    )
    const nowIso = endedAt.toISOString()

    const entry = normalizeEntry({
      id: data.activeTimer.id,
      category: data.activeTimer.category,
      description: data.activeTimer.description,
      startedAt: data.activeTimer.startedAt,
      endedAt: nowIso,
      durationSeconds,
      createdAt: nowIso,
      updatedAt: nowIso
    })

    data.entries.push(entry)
    data.activeTimer = null
    await saveData(data)
    return entry
  }

  async function addManualEntry({ category, description, startedAt, endedAt }) {
    const trimmedDescription = String(description ?? '').trim()
    if (!isValidCategory(category)) {
      throw new Error('Please select a work category.')
    }
    if (!trimmedDescription) {
      throw new Error('Description is required.')
    }

    const start = parseTimestamp(startedAt)
    const end = parseTimestamp(endedAt)
    if (!start || !end) {
      throw new Error('Start and end times are required.')
    }
    if (end.getTime() <= start.getTime()) {
      throw new Error('End time must be after start time.')
    }

    const nowIso = new Date().toISOString()
    const entry = normalizeEntry({
      id: generateId(),
      category,
      description: trimmedDescription,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      durationSeconds: Math.floor((end.getTime() - start.getTime()) / 1000),
      createdAt: nowIso,
      updatedAt: nowIso
    })

    const data = await getData()
    data.entries.push(entry)
    await saveData(data)
    return entry
  }

  async function updateEntry(entryId, updates) {
    const data = await getData()
    const index = data.entries.findIndex((entry) => entry.id === entryId)
    if (index === -1) {
      throw new Error('Entry not found.')
    }

    const current = data.entries[index]
    const category = updates.category ?? current.category
    const description = String(updates.description ?? current.description).trim()
    const startedAt = updates.startedAt ?? current.startedAt
    const endedAt = updates.endedAt ?? current.endedAt

    if (!isValidCategory(category)) {
      throw new Error('Please select a valid category.')
    }
    if (!description) {
      throw new Error('Description is required.')
    }

    const start = parseTimestamp(startedAt)
    const end = parseTimestamp(endedAt)
    if (!start || !end) {
      throw new Error('Start and end times are required.')
    }
    if (end.getTime() <= start.getTime()) {
      throw new Error('End time must be after start time.')
    }

    const updated = normalizeEntry({
      ...current,
      category,
      description,
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      durationSeconds: Math.floor((end.getTime() - start.getTime()) / 1000),
      updatedAt: new Date().toISOString()
    })

    data.entries[index] = updated
    await saveData(data)
    return updated
  }

  async function deleteEntry(entryId) {
    const data = await getData()
    const nextEntries = data.entries.filter((entry) => entry.id !== entryId)
    if (nextEntries.length === data.entries.length) {
      throw new Error('Entry not found.')
    }
    data.entries = nextEntries
    await saveData(data)
  }

  async function clearAllData() {
    await saveData({ ...DEFAULT_DATA })
  }

  function entriesToExportPayload(entries) {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: entries.map(normalizeEntry)
    }
  }

  async function importEntriesFromJson(rawText) {
    let parsed
    try {
      parsed = JSON.parse(rawText)
    } catch {
      throw new Error('Invalid JSON file.')
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Import file must be a JSON object.')
    }

    const importedEntries = Array.isArray(parsed.entries)
      ? parsed.entries
      : Array.isArray(parsed)
        ? parsed
        : null

    if (!importedEntries) {
      throw new Error('Import file must include an entries array.')
    }

    const validEntries = importedEntries.filter(isValidEntry).map(normalizeEntry)
    if (validEntries.length === 0) {
      throw new Error('No valid entries were found in the import file.')
    }

    const data = await getData()
    const existingIds = new Set(data.entries.map((entry) => entry.id))
    const existingSignatures = new Set(
      data.entries.map((entry) => `${entry.startedAt}|${entry.endedAt}|${entry.category}|${entry.description}`)
    )

    let added = 0
    let skipped = 0

    for (const entry of validEntries) {
      const signature = `${entry.startedAt}|${entry.endedAt}|${entry.category}|${entry.description}`
      if (existingIds.has(entry.id) || existingSignatures.has(signature)) {
        skipped += 1
        continue
      }
      data.entries.push(entry)
      existingIds.add(entry.id)
      existingSignatures.add(signature)
      added += 1
    }

    await saveData(data)
    return { added, skipped, totalValid: validEntries.length }
  }

  function filterEntries(entries, { dateFrom, dateTo, category, searchText }) {
    const from = dateFrom ? parseTimestamp(`${dateFrom}T00:00:00`) : null
    const to = dateTo ? parseTimestamp(`${dateTo}T23:59:59.999`) : null
    const query = String(searchText ?? '').trim().toLowerCase()

    return entries.filter((entry) => {
      const started = parseTimestamp(entry.startedAt)
      if (!started) return false

      if (from && started < from) return false
      if (to && started > to) return false
      if (category && entry.category !== category) return false
      if (query && !entry.description.toLowerCase().includes(query)) return false
      return true
    })
  }

  function getEntriesForToday(entries, now = new Date()) {
    const dayStart = FireTimerUtils.getStartOfDay(now)
    const dayEnd = new Date(dayStart)
    dayEnd.setHours(23, 59, 59, 999)

    return entries.filter((entry) => {
      const started = parseTimestamp(entry.startedAt)
      return started && started >= dayStart && started <= dayEnd
    })
  }

  function getEntriesForWeek(entries, now = new Date()) {
    const weekStart = FireTimerUtils.getStartOfWeek(now)
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 7)
    weekEnd.setMilliseconds(-1)

    return entries.filter((entry) => {
      const started = parseTimestamp(entry.startedAt)
      return started && started >= weekStart && started <= weekEnd
    })
  }

  function getCategoryTotals(entries) {
    const totals = new Map()
    for (const category of WORK_CATEGORIES) {
      totals.set(category, 0)
    }

    for (const entry of entries) {
      totals.set(
        entry.category,
        (totals.get(entry.category) || 0) + (Number(entry.durationSeconds) || 0)
      )
    }

    return totals
  }

  return {
    DEFAULT_DATA,
    getData,
    saveData,
    startTimer,
    stopTimer,
    addManualEntry,
    updateEntry,
    deleteEntry,
    clearAllData,
    entriesToExportPayload,
    importEntriesFromJson,
    filterEntries,
    getEntriesForToday,
    getEntriesForWeek,
    getCategoryTotals,
    isValidCategory,
    normalizeData
  }
})()

if (typeof globalThis !== 'undefined') {
  globalThis.FireTimerStorage = FireTimerStorage
}
