importScripts('../shared/constants.js', '../shared/utils.js', '../shared/storage.js')

/* global FireTimerConstants, FireTimerStorage, FireTimerUtils */
'use strict'

const { BADGE_ALARM_NAME, BADGE_UPDATE_INTERVAL_MINUTES } = FireTimerConstants
const { getElapsedSeconds, formatDuration, formatCompactDuration } = FireTimerUtils

async function updateBadgeFromStorage() {
  try {
    const data = await FireTimerStorage.getData()
    if (!data.activeTimer) {
      await chrome.action.setBadgeText({ text: '' })
      await chrome.action.setBadgeBackgroundColor({ color: '#546E7A' })
      await ensureBadgeAlarm(false)
      return
    }

    const elapsed = getElapsedSeconds(data.activeTimer.startedAt)
    const compact = formatCompactDuration(elapsed)
    const badgeText = compact.length <= 4 ? compact : 'ON'

    await chrome.action.setBadgeBackgroundColor({ color: '#D84315' })
    await chrome.action.setBadgeText({ text: badgeText })
    await chrome.action.setTitle({
      title: `FireTimer running: ${formatDuration(elapsed)}\n${data.activeTimer.category}\n${data.activeTimer.description}`
    })
    await ensureBadgeAlarm(true)
  } catch (error) {
    console.error('FireTimer badge update failed:', error)
  }
}

async function ensureBadgeAlarm(shouldExist) {
  const alarms = await chrome.alarms.getAll()
  const exists = alarms.some((alarm) => alarm.name === BADGE_ALARM_NAME)

  if (shouldExist && !exists) {
    await chrome.alarms.create(BADGE_ALARM_NAME, {
      periodInMinutes: BADGE_UPDATE_INTERVAL_MINUTES
    })
    return
  }

  if (!shouldExist && exists) {
    await chrome.alarms.clear(BADGE_ALARM_NAME)
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await FireTimerStorage.saveData(await FireTimerStorage.getData())
  await updateBadgeFromStorage()
})

chrome.runtime.onStartup.addListener(async () => {
  await updateBadgeFromStorage()
})

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === BADGE_ALARM_NAME) {
    await updateBadgeFromStorage()
  }
})

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[FireTimerConstants.STORAGE_KEY]) {
    updateBadgeFromStorage()
  }
})

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'REFRESH_BADGE') {
    updateBadgeFromStorage().then(() => sendResponse({ ok: true }))
    return true
  }
  return false
})

updateBadgeFromStorage()
