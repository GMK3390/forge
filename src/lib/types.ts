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
  bonusXP: number // streak milestones + day complete bonuses
}

export interface StreakData {
  metricId: string // metric ID or 'overall'
  currentStreak: number
  longestStreak: number
  lastCompletedDate: string | null // YYYY-MM-DD
}

export interface XPToast {
  id: string
  xp: number
  message: string
  isStreak: boolean
}

export type AppMode = 'planning' | 'execution'
