/* global globalThis */
const FireTimerConstants = (() => {
  const STORAGE_KEY = 'fireTimerData'

  const WORK_CATEGORIES = [
    'Ticket review and clarification',
    'Code or Shopify admin inspection',
    'Research and discovery',
    'Estimating and writing estimates',
    'Implementation',
    'Testing and validation',
    'Team communication',
    'Documentation',
    'Other'
  ]

  const BADGE_ALARM_NAME = 'fireTimerBadgeUpdate'
  const BADGE_UPDATE_INTERVAL_MINUTES = 1 / 12 // ~5 seconds (minimum practical alarm interval)

  return {
    STORAGE_KEY,
    WORK_CATEGORIES,
    BADGE_ALARM_NAME,
    BADGE_UPDATE_INTERVAL_MINUTES
  }
})()

if (typeof globalThis !== 'undefined') {
  globalThis.FireTimerConstants = FireTimerConstants
}
