export type MetricId =
  | 'workouts'
  | 'diet'
  | 'spending'
  | 'brand'
  | 'reading'
  | 'work'
  | 'recovery_court'
  | 'self_care'

export interface Metric {
  id: MetricId
  label: string
  color: string
  glow: string
  xp: number
}

export interface TimeBlock {
  id: string
  hour: number
  metricId: MetricId | null
  note: string
  completed: boolean
}

export interface DietLog {
  text: string
  completed: boolean
}

export interface SpendEntry {
  id: string
  amount: number
  justification: string
  date: string
}

export interface DayData {
  date: string // ISO date YYYY-MM-DD
  blocks: TimeBlock[]
  dietLog: DietLog
  xpEarned: number
}

export interface WeekData {
  weekStart: string // ISO date of Monday
  days: DayData[]
  weeklyBudget: number
  spendEntries: SpendEntry[]
  totalXP: number
}

export type AppMode = 'planning' | 'execution'
