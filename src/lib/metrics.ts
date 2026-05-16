import type { Metric, MetricId } from './types'

export const METRICS: Metric[] = [
  {
    id: 'workouts',
    label: 'Workouts',
    color: '#f97316',
    glow: 'shadow-[0_0_12px_#f97316]',
    xp: 10,
  },
  {
    id: 'diet',
    label: 'Diet',
    color: '#22c55e',
    glow: 'shadow-[0_0_12px_#22c55e]',
    xp: 10,
  },
  {
    id: 'spending',
    label: 'Spending',
    color: '#eab308',
    glow: 'shadow-[0_0_12px_#eab308]',
    xp: 10,
  },
  {
    id: 'brand',
    label: 'Brand',
    color: '#a855f7',
    glow: 'shadow-[0_0_12px_#a855f7]',
    xp: 10,
  },
  {
    id: 'reading',
    label: 'Reading',
    color: '#06b6d4',
    glow: 'shadow-[0_0_12px_#06b6d4]',
    xp: 10,
  },
  {
    id: 'work',
    label: 'Work',
    color: '#3b82f6',
    glow: 'shadow-[0_0_12px_#3b82f6]',
    xp: 10,
  },
  {
    id: 'recovery_court',
    label: 'Recovery Court',
    color: '#ec4899',
    glow: 'shadow-[0_0_12px_#ec4899]',
    xp: 10,
  },
  {
    id: 'self_care',
    label: 'Self Care',
    color: '#14b8a6',
    glow: 'shadow-[0_0_12px_#14b8a6]',
    xp: 10,
  },
]

export const METRIC_MAP = Object.fromEntries(
  METRICS.map((m) => [m.id, m])
) as Record<MetricId, Metric>

export const XP_BONUSES = {
  dayFullyPlanned: 50,
  dailyDialComplete: 25,
  streakMultiplierStart: 3,
}
