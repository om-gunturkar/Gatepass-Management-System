import { format, isToday, isTomorrow, isYesterday } from 'date-fns'

export const BLOCKS = ['A', 'B', 'C', 'D']

export const PASS_TYPES = {
  day: { label: 'Day outing', rule: 'Back the same day, by 9 PM' },
  overnight: { label: 'Overnight', rule: 'Up to 2 days' },
  home: { label: 'Home leave', rule: 'Up to 15 days' },
  emergency: { label: 'Emergency', rule: 'Up to 3 days' },
}

const dayName = (date) => {
  if (isToday(date)) return 'Today'
  if (isTomorrow(date)) return 'Tomorrow'
  if (isYesterday(date)) return 'Yesterday'
  return format(date, 'EEE d MMM')
}

export const formatTime = (value) => {
  const date = new Date(value)
  return `${dayName(date)}, ${format(date, 'h:mm a')}`
}

export const formatDuration = (minutes) => {
  if (minutes < 60) return `${minutes} min`
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
  const days = Math.floor(minutes / 60 / 24)
  return `${days} ${days === 1 ? 'day' : 'days'} ${Math.floor((minutes / 60) % 24)} h`
}

export const minutesLate = (returnBy) => Math.floor((Date.now() - new Date(returnBy)) / 60000)

export const toInputValue = (date) => format(date, "yyyy-MM-dd'T'HH:mm")

export const describeStudent = ({ rollNo, block, room }) => `${rollNo}, Block ${block}, Room ${room}`
