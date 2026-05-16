'use client'

import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react'
import type {
  WeekData,
  DayData,
  TimeBlock,
  SpendEntry,
  AppMode,
  StreakData,
  XPToast,
} from '@/lib/types'
import {
  makeDayData,
  getMonday,
  toISODate,
  getWeekDates,
  calcDayXP,
  calcDayProgress,
} from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import {
  loadStreaks,
  updateStreak,
  MILESTONE_BONUSES,
  MILESTONE_LABELS,
} from '@/lib/streaks'
import { METRIC_MAP } from '@/lib/metrics'

interface ForgeState {
  week: WeekData
  mode: AppMode
  selectedDay: string | null
  weeklyBudget: number
  syncing: boolean
  streaks: StreakData[]
}

type Action =
  | { type: 'SET_WEEK'; week: WeekData }
  | { type: 'SET_MODE'; mode: AppMode }
  | { type: 'SET_SELECTED_DAY'; date: string | null }
  | { type: 'UPDATE_BLOCK'; date: string; block: TimeBlock }
  | { type: 'UPDATE_DIET'; date: string; text: string; completed: boolean }
  | { type: 'ADD_SPEND'; entry: SpendEntry }
  | { type: 'REMOVE_SPEND'; id: string }
  | { type: 'SET_BUDGET'; amount: number }
  | { type: 'NAVIGATE_WEEK'; direction: 'prev' | 'next'; savedWeek?: WeekData }
  | { type: 'SET_SYNCING'; syncing: boolean }
  | { type: 'SET_STREAKS'; streaks: StreakData[] }
  | { type: 'UPDATE_STREAK'; streak: StreakData }
  | { type: 'ADD_BONUS_XP'; amount: number }

function makeWeek(weekStart: Date, budget: number): WeekData {
  const dates = getWeekDates(weekStart)
  return {
    weekStart: toISODate(weekStart),
    days: dates.map((d) => makeDayData(toISODate(d))),
    weeklyBudget: budget,
    spendEntries: [],
    totalXP: 0,
    bonusXP: 0,
  }
}

function recalcWeekXP(week: WeekData): number {
  return week.days.reduce((sum, d) => sum + calcDayXP(d), 0)
}

function reducer(state: ForgeState, action: Action): ForgeState {
  switch (action.type) {
    case 'SET_WEEK': {
      const incoming = action.week
      return {
        ...state,
        week: { ...incoming, bonusXP: incoming.bonusXP ?? 0 },
      }
    }

    case 'SET_MODE':
      return { ...state, mode: action.mode }

    case 'SET_SELECTED_DAY':
      return { ...state, selectedDay: action.date }

    case 'SET_SYNCING':
      return { ...state, syncing: action.syncing }

    case 'SET_STREAKS':
      return { ...state, streaks: action.streaks }

    case 'UPDATE_STREAK': {
      const rest = state.streaks.filter(
        (s) => s.metricId !== action.streak.metricId
      )
      return { ...state, streaks: [...rest, action.streak] }
    }

    case 'ADD_BONUS_XP':
      return {
        ...state,
        week: { ...state.week, bonusXP: (state.week.bonusXP ?? 0) + action.amount },
      }

    case 'UPDATE_BLOCK': {
      const days = state.week.days.map((day) => {
        if (day.date !== action.date) return day
        const blocks = day.blocks.map((b) =>
          b.id === action.block.id ? action.block : b
        )
        const updated: DayData = { ...day, blocks }
        updated.xpEarned = calcDayXP(updated)
        return updated
      })
      const week = {
        ...state.week,
        days,
        totalXP: recalcWeekXP({ ...state.week, days }),
      }
      return { ...state, week }
    }

    case 'UPDATE_DIET': {
      const days = state.week.days.map((day) => {
        if (day.date !== action.date) return day
        const updated: DayData = {
          ...day,
          dietLog: { text: action.text, completed: action.completed },
        }
        updated.xpEarned = calcDayXP(updated)
        return updated
      })
      const week = {
        ...state.week,
        days,
        totalXP: recalcWeekXP({ ...state.week, days }),
      }
      return { ...state, week }
    }

    case 'ADD_SPEND': {
      const spendEntries = [...state.week.spendEntries, action.entry]
      return { ...state, week: { ...state.week, spendEntries } }
    }

    case 'REMOVE_SPEND': {
      const spendEntries = state.week.spendEntries.filter(
        (e) => e.id !== action.id
      )
      return { ...state, week: { ...state.week, spendEntries } }
    }

    case 'SET_BUDGET':
      return {
        ...state,
        weeklyBudget: action.amount,
        week: { ...state.week, weeklyBudget: action.amount },
      }

    case 'NAVIGATE_WEEK': {
      const current = new Date(state.week.weekStart)
      current.setDate(
        current.getDate() + (action.direction === 'next' ? 7 : -7)
      )
      const localKey = `forge_week_${toISODate(current)}`
      const localSaved =
        typeof window !== 'undefined' ? localStorage.getItem(localKey) : null
      const raw =
        action.savedWeek ??
        (localSaved ? JSON.parse(localSaved) : makeWeek(current, state.weeklyBudget))
      const week = { bonusXP: 0, ...raw }
      return { ...state, week, selectedDay: null }
    }

    default:
      return state
  }
}

interface ForgeContextValue {
  state: ForgeState
  dispatch: React.Dispatch<Action>
  currentDay: DayData | null
  checkBlock: (date: string, block: TimeBlock) => void
  toasts: XPToast[]
  dismissToast: (id: string) => void
}

const ForgeContext = createContext<ForgeContextValue | null>(null)

async function loadWeekFromSupabase(weekStart: string): Promise<WeekData | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('weeks')
    .select('data')
    .eq('user_id', user.id)
    .eq('week_start', weekStart)
    .single()

  return data?.data ?? null
}

async function saveWeekToSupabase(week: WeekData): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase.from('weeks').upsert(
    { user_id: user.id, week_start: week.weekStart, data: week },
    { onConflict: 'user_id,week_start' }
  )
  if (error) console.error('[forge] upsert error:', error.message)
}

export function ForgeProvider({ children }: { children: React.ReactNode }) {
  const monday = getMonday(new Date())

  const [state, dispatch] = useReducer(reducer, {
    week: makeWeek(monday, 500),
    mode: 'planning',
    selectedDay: null,
    weeklyBudget: 500,
    syncing: false,
    streaks: [],
  })

  const [toasts, setToasts] = useState<XPToast[]>([])

  const addToast = useCallback((toast: XPToast) => {
    setToasts((prev) => [...prev, toast])
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Load week + streaks on mount
  useEffect(() => {
    async function load() {
      dispatch({ type: 'SET_SYNCING', syncing: true })
      const [cloud, streaks] = await Promise.all([
        loadWeekFromSupabase(state.week.weekStart),
        loadStreaks(),
      ])
      if (cloud) {
        dispatch({ type: 'SET_WEEK', week: cloud })
      } else {
        const localKey = `forge_week_${state.week.weekStart}`
        const saved = localStorage.getItem(localKey)
        if (saved) dispatch({ type: 'SET_WEEK', week: JSON.parse(saved) })
      }
      dispatch({ type: 'SET_STREAKS', streaks })
      dispatch({ type: 'SET_SYNCING', syncing: false })
    }
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced sync to Supabase
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const localKey = `forge_week_${state.week.weekStart}`
    localStorage.setItem(localKey, JSON.stringify(state.week))

    if (syncTimer.current) clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(() => {
      saveWeekToSupabase(state.week)
    }, 1000)

    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current)
    }
  }, [state.week])

  // Handle block completion — updates streak + fires bonus XP toasts
  const checkBlock = useCallback(
    (date: string, block: TimeBlock) => {
      dispatch({ type: 'UPDATE_BLOCK', date, block })

      if (!block.completed || !block.metricId) return

      // Calculate if this block makes the day 100% complete
      const day = state.week.days.find((d) => d.date === date)

      async function processStreaks() {
        const metricLabel = METRIC_MAP[block.metricId!]?.label ?? block.metricId!

        // Update metric streak
        const { streak, newMilestones } = await updateStreak(block.metricId!, date)
        dispatch({ type: 'UPDATE_STREAK', streak })

        for (const milestone of newMilestones) {
          const xp = MILESTONE_BONUSES[milestone]
          dispatch({ type: 'ADD_BONUS_XP', amount: xp })
          addToast({
            id: `${Date.now()}-streak-${milestone}`,
            xp,
            message: `${MILESTONE_LABELS[milestone]} ${metricLabel} Streak!`,
            isStreak: true,
          })
        }

        // Check overall day completion
        if (day) {
          const updatedBlocks = day.blocks.map((b) =>
            b.id === block.id ? block : b
          )
          const updatedDay = { ...day, blocks: updatedBlocks }
          if (calcDayProgress(updatedDay) === 100) {
            const { streak: overallStreak, newMilestones: overallMilestones } =
              await updateStreak('overall', date)
            dispatch({ type: 'UPDATE_STREAK', streak: overallStreak })

            // Day complete bonus
            dispatch({ type: 'ADD_BONUS_XP', amount: 25 })
            addToast({
              id: `${Date.now()}-day-complete`,
              xp: 25,
              message: 'Day Complete! 💯',
              isStreak: false,
            })

            for (const milestone of overallMilestones) {
              const xp = MILESTONE_BONUSES[milestone]
              dispatch({ type: 'ADD_BONUS_XP', amount: xp })
              addToast({
                id: `${Date.now()}-overall-${milestone}`,
                xp,
                message: `${MILESTONE_LABELS[milestone]} Daily Streak!`,
                isStreak: true,
              })
            }
          }
        }
      }

      processStreaks()
    },
    [state.week.days, addToast]
  )

  const currentDay = state.selectedDay
    ? (state.week.days.find((d) => d.date === state.selectedDay) ?? null)
    : null

  return (
    <ForgeContext.Provider
      value={{ state, dispatch, currentDay, checkBlock, toasts, dismissToast }}
    >
      {children}
    </ForgeContext.Provider>
  )
}

export function useForge() {
  const ctx = useContext(ForgeContext)
  if (!ctx) throw new Error('useForge must be used within ForgeProvider')
  return ctx
}
