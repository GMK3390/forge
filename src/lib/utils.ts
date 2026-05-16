import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { DayData, TimeBlock, MetricId } from './types'
import { METRICS } from './metrics'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getWeekDates(weekStart: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    return d
  })
}

export function getMonday(date: Date): Date {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  d.setHours(0, 0, 0, 0)
  return d
}

export function toISODate(date: Date): string {
  return date.toISOString().split('T')[0]
}

export function formatHour(hour: number): string {
  if (hour === 0) return '12 AM'
  if (hour === 12) return '12 PM'
  return hour < 12 ? `${hour} AM` : `${hour - 12} PM`
}

export function makeDayData(date: string): DayData {
  return {
    date,
    blocks: Array.from({ length: 24 }, (_, hour) => ({
      id: `${date}-${hour}`,
      hour,
      metricId: null,
      note: '',
      completed: false,
    })),
    dietLog: { text: '', completed: false },
    xpEarned: 0,
  }
}

export function calcDayXP(day: DayData): number {
  let xp = 0
  for (const block of day.blocks) {
    if (block.completed && block.metricId) xp += 10
  }
  if (day.dietLog.completed) xp += 10
  return xp
}

export function calcMetricProgress(
  day: DayData,
  metricId: MetricId
): { planned: number; completed: number; pct: number } {
  const blocks = day.blocks.filter((b) => b.metricId === metricId)
  const planned = blocks.length
  const completed = blocks.filter((b) => b.completed).length
  const pct = planned === 0 ? 0 : Math.round((completed / planned) * 100)
  return { planned, completed, pct }
}

export function calcDayProgress(day: DayData): number {
  const assigned = day.blocks.filter((b) => b.metricId !== null)
  const completed = assigned.filter((b) => b.completed)
  // include diet as one unit
  const totalPlanned = assigned.length + 1
  const totalCompleted = completed.length + (day.dietLog.completed ? 1 : 0)
  if (totalPlanned === 0) return 0
  return Math.round((totalCompleted / totalPlanned) * 100)
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount)
}

export function shortDayName(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'short' })
}

export function shortDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
