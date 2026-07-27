importScripts('../shared/constants.js', '../shared/utils.js', '../shared/storage.js')

/* global FireTimerConstants, FireTimerStorage, FireTimerUtils */
'use strict'
const { BADGE_ALARM_NAME, BADGE_UPDATE_INTERVAL_MINUTES } = FireTimerConstants
const { getElapsedSeconds, formatDuration, formatCompactDuration } = FireTimerUtils

async function updateBadgeFromStorage() {
  try {
    const data = await FireTimerStorage.getData()
    if (!data.activeTimer) {
      await browser.action.setBadgeText({ text: '' })
      await browser.action.setBadgeBackgroundColor({ color: '#546E7A' })
      return
    }

    const elapsed = getElapsedSeconds(data.activeTimer.startedAt)
    const compact = formatCompactDuration(elapsed)
    const badgeText = compact.length <= 4 ? compact : 'ON'

    await browser.action.setBadgeBackgroundColor({ color: '#D84315' })
    await browser.action.setBadgeText({ text: badgeText })
    await browser.action.setTitle({
      title: `FireTimer running: ${formatDuration(elapsed)}\n${data.activeTimer.category}\n${data.activeTimer.description}`
    })
  } catch (error) {
    console.error('FireTimer badge update failed:', error)
  }
}

async function ensureBadgeAlarm() {
  const alarms = await browser.alarms.getAll()
  const exists = alarms.some((alarm) => alarm.name === BADGE_ALARM_NAME)
  if (!exists) {
    await browser.alarms.create(BADGE_ALARM_NAME, {
      periodInMinutes: BADGE_UPDATE_INTERVAL_MINUTES
    })
  }
}

browser.runtime.onInstalled.addListener(async () => {
  await FireTimerStorage.saveData(await FireTimerStorage.getData())
  await ensureBadgeAlarm()
  await updateBadgeFromStorage()
})

browser.runtime.onStartup.addListener(async () => {
  await ensureBadgeAlarm()
  await updateBadgeFromStorage()
})

browser.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === BADGE_ALARM_NAME) {
    await updateBadgeFromStorage()
  }
})

browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[FireTimerConstants.STORAGE_KEY]) {
    updateBadgeFromStorage()
  }
})

browser.runtime.onMessage.addListener((message) => {
  if (message?.type === 'REFRESH_BADGE') {
    return updateBadgeFromStorage()
  }
  return undefined
})

ensureBadgeAlarm()
updateBadgeFromStorage()
