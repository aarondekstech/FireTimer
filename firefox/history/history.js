/* global FireTimerConstants, FireTimerStorage, FireTimerUtils */
'use strict'

const {
  escapeHtml,
  escapeCsvField,
  formatDuration,
  formatTimeLocal,
  formatDateLocal,
  groupEntriesByDate,
  sumEntryDurations,
  getElapsedSeconds
} = FireTimerUtils

const filtersForm = document.getElementById('filtersForm')
const filterDateFrom = document.getElementById('filterDateFrom')
const filterDateTo = document.getElementById('filterDateTo')
const filterCategory = document.getElementById('filterCategory')
const filterSearch = document.getElementById('filterSearch')
const clearFiltersButton = document.getElementById('clearFiltersButton')

const summaryToday = document.getElementById('summaryToday')
const summaryWeek = document.getElementById('summaryWeek')
const summaryFiltered = document.getElementById('summaryFiltered')
const summaryOverall = document.getElementById('summaryOverall')
const categoryTotalsList = document.getElementById('categoryTotalsList')
const entriesContainer = document.getElementById('entriesContainer')
const entriesCount = document.getElementById('entriesCount')

const addEntryButton = document.getElementById('addEntryButton')
const exportCsvButton = document.getElementById('exportCsvButton')
const exportJsonButton = document.getElementById('exportJsonButton')
const importJsonInput = document.getElementById('importJsonInput')
const clearAllButton = document.getElementById('clearAllButton')

const entryDialog = document.getElementById('entryDialog')
const entryForm = document.getElementById('entryForm')
const entryDialogTitle = document.getElementById('entryDialogTitle')
const entryIdInput = document.getElementById('entryId')
const entryCategory = document.getElementById('entryCategory')
const entryDescription = document.getElementById('entryDescription')
const entryStartedAt = document.getElementById('entryStartedAt')
const entryEndedAt = document.getElementById('entryEndedAt')
const entryFormError = document.getElementById('entryFormError')
const cancelEntryButton = document.getElementById('cancelEntryButton')

let allData = { activeTimer: null, entries: [] }
let dialogMode = 'edit'

function toDateTimeLocalValue(isoString) {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60 * 1000)
  return local.toISOString().slice(0, 16)
}

function fromDateTimeLocalValue(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function populateCategoryOptions(selectElement, includeAllOption = false) {
  selectElement.innerHTML = includeAllOption
    ? '<option value="">All categories</option>'
    : '<option value="">Select category…</option>'

  for (const category of FireTimerConstants.WORK_CATEGORIES) {
    const option = document.createElement('option')
    option.value = category
    option.textContent = category
    selectElement.appendChild(option)
  }
}

function getFilterValues() {
  return {
    dateFrom: filterDateFrom.value,
    dateTo: filterDateTo.value,
    category: filterCategory.value,
    searchText: filterSearch.value
  }
}

function getFilteredEntries() {
  return FireTimerStorage.filterEntries(allData.entries, getFilterValues())
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function setEntryFormError(message) {
  if (!message) {
    entryFormError.hidden = true
    entryFormError.textContent = ''
    return
  }
  entryFormError.hidden = false
  entryFormError.textContent = message
}

function renderCategoryTotals(entries) {
  categoryTotalsList.innerHTML = ''
  const totals = FireTimerStorage.getCategoryTotals(entries)

  for (const category of FireTimerConstants.WORK_CATEGORIES) {
    const seconds = totals.get(category) || 0
    if (seconds === 0) continue

    const item = document.createElement('li')
    item.innerHTML = `<span>${escapeHtml(category)}</span><strong>${escapeHtml(formatDuration(seconds))}</strong>`
    categoryTotalsList.appendChild(item)
  }

  if (!categoryTotalsList.children.length) {
    const item = document.createElement('li')
    item.textContent = 'No tracked time yet.'
    categoryTotalsList.appendChild(item)
  }
}

function renderSummary() {
  const filteredEntries = getFilteredEntries()
  const todayEntries = FireTimerStorage.getEntriesForToday(allData.entries)
  const weekEntries = FireTimerStorage.getEntriesForWeek(allData.entries)

  let todaySeconds = sumEntryDurations(todayEntries)
  if (allData.activeTimer) {
    todaySeconds += getElapsedSeconds(allData.activeTimer.startedAt)
  }

  summaryToday.textContent = formatDuration(todaySeconds)
  summaryWeek.textContent = formatDuration(sumEntryDurations(weekEntries))
  summaryFiltered.textContent = formatDuration(sumEntryDurations(filteredEntries))
  summaryOverall.textContent = formatDuration(sumEntryDurations(allData.entries))
  renderCategoryTotals(filteredEntries)
}

function renderEntryCard(entry) {
  const article = document.createElement('article')
  article.className = 'entry-card'
  article.dataset.entryId = entry.id

  article.innerHTML = `
    <dl class="entry-card__meta">
      <div>
        <dt>Start</dt>
        <dd>${escapeHtml(formatTimeLocal(entry.startedAt))}</dd>
      </div>
      <div>
        <dt>End</dt>
        <dd>${escapeHtml(formatTimeLocal(entry.endedAt))}</dd>
      </div>
      <div>
        <dt>Duration</dt>
        <dd>${escapeHtml(formatDuration(entry.durationSeconds))}</dd>
      </div>
      <div>
        <dt>Category</dt>
        <dd>${escapeHtml(entry.category)}</dd>
      </div>
    </dl>
    <p class="entry-card__description">${escapeHtml(entry.description)}</p>
    <div class="entry-card__actions">
      <button type="button" class="btn btn-link edit-entry-button" data-entry-id="${escapeHtml(entry.id)}">Edit</button>
      <button type="button" class="btn btn-danger delete-entry-button" data-entry-id="${escapeHtml(entry.id)}">Delete</button>
    </div>
  `

  return article
}

function renderEntries() {
  const filteredEntries = getFilteredEntries()
  entriesCount.textContent = `${filteredEntries.length} ${filteredEntries.length === 1 ? 'entry' : 'entries'}`
  entriesContainer.innerHTML = ''

  if (filteredEntries.length === 0) {
    const empty = document.createElement('p')
    empty.className = 'empty-state'
    empty.textContent = allData.entries.length
      ? 'No entries match the current filters.'
      : 'No entries yet. Start a timer from the popup or add one manually.'
    entriesContainer.appendChild(empty)
    renderSummary()
    return
  }

  const grouped = groupEntriesByDate(filteredEntries)
  for (const [dateKey, entries] of grouped.entries()) {
    const section = document.createElement('section')
    section.className = 'date-group'

    const header = document.createElement('div')
    header.className = 'date-group__header'
    header.innerHTML = `
      <span>${escapeHtml(formatDateLocal(`${dateKey}T12:00:00`))}</span>
      <span>${escapeHtml(formatDuration(sumEntryDurations(entries)))}</span>
    `

    section.appendChild(header)
    for (const entry of entries) {
      section.appendChild(renderEntryCard(entry))
    }
    entriesContainer.appendChild(section)
  }

  renderSummary()
}

async function refreshPage() {
  allData = await FireTimerStorage.getData()
  renderEntries()
}

function openEntryDialog(mode, entry = null) {
  dialogMode = mode
  setEntryFormError('')
  populateCategoryOptions(entryCategory, false)

  if (mode === 'add') {
    entryDialogTitle.textContent = 'Add entry'
    entryIdInput.value = ''
    entryCategory.value = ''
    entryDescription.value = ''
    const now = new Date()
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
    entryStartedAt.value = toDateTimeLocalValue(oneHourAgo.toISOString())
    entryEndedAt.value = toDateTimeLocalValue(now.toISOString())
  } else if (entry) {
    entryDialogTitle.textContent = 'Edit entry'
    entryIdInput.value = entry.id
    entryCategory.value = entry.category
    entryDescription.value = entry.description
    entryStartedAt.value = toDateTimeLocalValue(entry.startedAt)
    entryEndedAt.value = toDateTimeLocalValue(entry.endedAt)
  }

  entryDialog.showModal()
}

function closeEntryDialog() {
  entryDialog.close()
  setEntryFormError('')
}

async function handleEntryFormSubmit(event) {
  event.preventDefault()
  setEntryFormError('')

  const startedAt = fromDateTimeLocalValue(entryStartedAt.value)
  const endedAt = fromDateTimeLocalValue(entryEndedAt.value)

  try {
    if (dialogMode === 'add') {
      await FireTimerStorage.addManualEntry({
        category: entryCategory.value,
        description: entryDescription.value,
        startedAt: startedAt?.toISOString(),
        endedAt: endedAt?.toISOString()
      })
    } else {
      await FireTimerStorage.updateEntry(entryIdInput.value, {
        category: entryCategory.value,
        description: entryDescription.value,
        startedAt: startedAt?.toISOString(),
        endedAt: endedAt?.toISOString()
      })
    }

    closeEntryDialog()
    await refreshPage()
  } catch (error) {
    setEntryFormError(error.message || 'Unable to save entry.')
  }
}

async function handleDeleteEntry(entryId) {
  const entry = allData.entries.find((item) => item.id === entryId)
  if (!entry) return

  const confirmed = window.confirm(
    `Delete this entry?\n\n${entry.category}\n${entry.description}\n${formatTimeLocal(entry.startedAt)} – ${formatTimeLocal(entry.endedAt)}`
  )
  if (!confirmed) return

  try {
    await FireTimerStorage.deleteEntry(entryId)
    await refreshPage()
  } catch (error) {
    window.alert(error.message || 'Unable to delete entry.')
  }
}

function exportCsv() {
  const entries = [...allData.entries].sort(
    (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
  )

  const headers = [
    'id',
    'category',
    'description',
    'startedAt',
    'endedAt',
    'durationSeconds',
    'createdAt',
    'updatedAt'
  ]

  const rows = entries.map((entry) =>
    [
      entry.id,
      entry.category,
      entry.description,
      entry.startedAt,
      entry.endedAt,
      entry.durationSeconds,
      entry.createdAt,
      entry.updatedAt
    ]
      .map(escapeCsvField)
      .join(',')
  )

  const csv = [headers.join(','), ...rows].join('\r\n')
  downloadFile(`firetimer-export-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8')
}

function exportJson() {
  const payload = FireTimerStorage.entriesToExportPayload(allData.entries)
  const json = JSON.stringify(payload, null, 2)
  downloadFile(`firetimer-export-${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json;charset=utf-8')
}

async function handleImportJson(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return

  try {
    const text = await file.text()
    const result = await FireTimerStorage.importEntriesFromJson(text)
    window.alert(
      `Import complete.\nAdded: ${result.added}\nSkipped duplicates: ${result.skipped}\nValid entries in file: ${result.totalValid}`
    )
    await refreshPage()
  } catch (error) {
    window.alert(error.message || 'Import failed.')
  }
}

async function handleClearAll() {
  const confirmed = window.confirm(
    'Clear ALL FireTimer data?\n\nThis permanently removes every saved entry and any active timer. Export first if you need a backup.'
  )
  if (!confirmed) return

  const typed = window.prompt('Type DELETE to confirm clearing all data:')
  if (typed !== 'DELETE') {
    window.alert('Clear all cancelled.')
    return
  }

  await FireTimerStorage.clearAllData()
  await browser.runtime.sendMessage({ type: 'REFRESH_BADGE' })
  await refreshPage()
}

entriesContainer.addEventListener('click', async (event) => {
  const target = event.target
  if (!(target instanceof HTMLElement)) return

  const entryId = target.dataset.entryId
  if (!entryId) return

  if (target.classList.contains('edit-entry-button')) {
    const entry = allData.entries.find((item) => item.id === entryId)
    if (entry) openEntryDialog('edit', entry)
  }

  if (target.classList.contains('delete-entry-button')) {
    await handleDeleteEntry(entryId)
  }
})

filtersForm.addEventListener('input', renderEntries)
clearFiltersButton.addEventListener('click', () => {
  filterDateFrom.value = ''
  filterDateTo.value = ''
  filterCategory.value = ''
  filterSearch.value = ''
  renderEntries()
})

addEntryButton.addEventListener('click', () => openEntryDialog('add'))
exportCsvButton.addEventListener('click', exportCsv)
exportJsonButton.addEventListener('click', exportJson)
importJsonInput.addEventListener('change', handleImportJson)
clearAllButton.addEventListener('click', handleClearAll)
entryForm.addEventListener('submit', handleEntryFormSubmit)
cancelEntryButton.addEventListener('click', closeEntryDialog)

entryDialog.addEventListener('cancel', (event) => {
  event.preventDefault()
  closeEntryDialog()
})

browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[FireTimerConstants.STORAGE_KEY]) {
    refreshPage()
  }
})

populateCategoryOptions(filterCategory, true)
populateCategoryOptions(entryCategory, false)
refreshPage()
