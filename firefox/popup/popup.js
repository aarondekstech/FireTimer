/* global FireTimerConstants, FireTimerStorage, FireTimerUtils */
'use strict'

const {
  formatDuration,
  getElapsedSeconds,
  sumEntryDurations
} = FireTimerUtils

const categorySelect = document.getElementById('categorySelect')
const descriptionInput = document.getElementById('descriptionInput')
const startButton = document.getElementById('startButton')
const stopButton = document.getElementById('stopButton')
const elapsedTime = document.getElementById('elapsedTime')
const statusLabel = document.getElementById('statusLabel')
const statusCard = document.getElementById('timerStatus')
const todayTotal = document.getElementById('todayTotal')
const formError = document.getElementById('formError')
const openHistoryButton = document.getElementById('openHistoryButton')

let tickIntervalId = null
let currentData = null

function setFormError(message) {
  if (!message) {
    formError.hidden = true
    formError.textContent = ''
    return
  }
  formError.hidden = false
  formError.textContent = message
}

function populateCategories(selectedValue = '') {
  categorySelect.innerHTML = '<option value="">Select category…</option>'
  for (const category of FireTimerConstants.WORK_CATEGORIES) {
    const option = document.createElement('option')
    option.value = category
    option.textContent = category
    if (category === selectedValue) {
      option.selected = true
    }
    categorySelect.appendChild(option)
  }
}

function getTodayTotalSeconds(data) {
  const todayEntries = FireTimerStorage.getEntriesForToday(data.entries)
  let total = sumEntryDurations(todayEntries)
  if (data.activeTimer) {
    total += getElapsedSeconds(data.activeTimer.startedAt)
  }
  return total
}

function updateTodayTotal(data) {
  todayTotal.textContent = formatDuration(getTodayTotalSeconds(data))
}

function setRunningUi(activeTimer) {
  const isRunning = Boolean(activeTimer)
  statusCard.classList.toggle('is-active', isRunning)
  statusLabel.textContent = isRunning ? 'Timer running' : 'Timer stopped'
  startButton.hidden = isRunning
  stopButton.hidden = !isRunning
  categorySelect.disabled = isRunning
  descriptionInput.disabled = isRunning

  if (isRunning) {
    categorySelect.value = activeTimer.category
    descriptionInput.value = activeTimer.description
    elapsedTime.textContent = formatDuration(getElapsedSeconds(activeTimer.startedAt))
  } else {
    elapsedTime.textContent = '00:00:00'
  }
}

function stopTicking() {
  if (tickIntervalId !== null) {
    clearInterval(tickIntervalId)
    tickIntervalId = null
  }
}

function startTicking() {
  stopTicking()
  tickIntervalId = setInterval(() => {
    if (!currentData?.activeTimer) {
      stopTicking()
      return
    }
    elapsedTime.textContent = formatDuration(
      getElapsedSeconds(currentData.activeTimer.startedAt)
    )
    updateTodayTotal(currentData)
  }, 1000)
}

async function refreshUi() {
  currentData = await FireTimerStorage.getData()
  populateCategories(currentData.activeTimer?.category ?? categorySelect.value)
  setRunningUi(currentData.activeTimer)
  updateTodayTotal(currentData)

  if (currentData.activeTimer) {
    startTicking()
  } else {
    stopTicking()
  }
}

async function handleStart() {
  setFormError('')
  startButton.disabled = true

  try {
    await FireTimerStorage.startTimer({
      category: categorySelect.value,
      description: descriptionInput.value
    })
    await browser.runtime.sendMessage({ type: 'REFRESH_BADGE' })
    await refreshUi()
  } catch (error) {
    setFormError(error.message || 'Unable to start timer.')
  } finally {
    startButton.disabled = false
  }
}

async function handleStop() {
  setFormError('')
  stopButton.disabled = true

  try {
    await FireTimerStorage.stopTimer()
    await browser.runtime.sendMessage({ type: 'REFRESH_BADGE' })
    descriptionInput.value = ''
    categorySelect.value = ''
    await refreshUi()
  } catch (error) {
    setFormError(error.message || 'Unable to stop timer.')
  } finally {
    stopButton.disabled = false
  }
}

function openHistoryPage() {
  browser.tabs.create({ url: browser.runtime.getURL('history/history.html') })
}

startButton.addEventListener('click', handleStart)
stopButton.addEventListener('click', handleStop)
openHistoryButton.addEventListener('click', openHistoryPage)

browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[FireTimerConstants.STORAGE_KEY]) {
    refreshUi()
  }
})

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    refreshUi()
  }
})

populateCategories()
refreshUi()

window.addEventListener('unload', stopTicking)
