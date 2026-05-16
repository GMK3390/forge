'use client'

import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useRef,
} from 'react'
import type { WeekData, DayData, TimeBlock, SpendEntry, AppMode } from '@/lib/types'
import { makeDayData, getMonday, toISODate, getWeekDates, calcDayXP } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

interface ForgeState {
  week: WeekData
  mode: AppMode
  selectedDay: string | null
  weeklyBudget: number
  syncing: boolean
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

function makeWeek(weekStart: Date, budget: number): WeekData {
  const dates = getWeekDates(weekStart)
  return {
    weekStart: toISODate(weekStart),
    days: dates.map((d) => makeDayData(toISODate(d))),
    weeklyBudget: budget,
    spendEntries: [],
    totalXP: 0,
  }
}

function recalcWeekXP(week: WeekData): number {
  return week.days.reduce((sum, d) => sum + calcDayXP(d), 0)
}

function reducer(state: ForgeState, action: Action): ForgeState {
  switch (action.type) {
    case 'SET_WEEK':
      return { ...state, week: action.week }

    case 'SET_MODE':
      return { ...state, mode: action.mode }

    case 'SET_SELECTED_DAY':
      return { ...state, selectedDay: action.date }

    case 'SET_SYNCING':
      return { ...state, syncing: action.syncing }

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
      const week = { ...state.week, days, totalXP: recalcWeekXP({ ...state.week, days }) }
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
      const week = { ...state.week, days, totalXP: recalcWeekXP({ ...state.week, days }) }
      return { ...state, week }
    }

    case 'ADD_SPEND': {
      const spendEntries = [...state.week.spendEntries, action.entry]
      return { ...state, week: { ...state.week, spendEntries } }
    }

    case 'REMOVE_SPEND': {
      const spendEntries = state.week.spendEntries.filter((e) => e.id !== action.id)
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
      current.setDate(current.getDate() + (action.direction === 'next' ? 7 : -7))
      // Use cloud data if available, else localStorage, else fresh week
      const localKey = `forge_week_${toISODate(current)}`
      const localSaved = typeof window !== 'undefined' ? localStorage.getItem(localKey) : null
      const week =
        action.savedWeek ??
        (localSaved ? JSON.parse(localSaved) : makeWeek(current, state.weeklyBudget))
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
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError) { console.error('[forge] auth error:', userError.message); return }
  if (!user) { console.warn('[forge] no user session, skipping save'); return }

  const { error } = await supabase.from('weeks').upsert(
    { user_id: user.id, week_start: week.weekStart, data: week },
    { onConflict: 'user_id,week_start' }
  )
  if (error) console.error('[forge] upsert error:', error.message, error.details)
  else console.log('[forge] saved week', week.weekStart)
}

export function ForgeProvider({ children }: { children: React.ReactNode }) {
  const monday = getMonday(new Date())

  const [state, dispatch] = useReducer(reducer, {
    week: makeWeek(monday, 500),
    mode: 'planning',
    selectedDay: null,
    weeklyBudget: 500,
    syncing: false,
  })

  // Load current week on mount — cloud first, localStorage fallback
  useEffect(() => {
    async function load() {
      dispatch({ type: 'SET_SYNCING', syncing: true })
      const cloud = await loadWeekFromSupabase(state.week.weekStart)
      if (cloud) {
        dispatch({ type: 'SET_WEEK', week: cloud })
      } else {
        const localKey = `forge_week_${state.week.weekStart}`
        const saved = localStorage.getItem(localKey)
        if (saved) dispatch({ type: 'SET_WEEK', week: JSON.parse(saved) })
      }
      dispatch({ type: 'SET_SYNCING', syncing: false })
    }
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced sync: localStorage immediately, Supabase after 1s quiet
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

  const currentDay = state.selectedDay
    ? (state.week.days.find((d) => d.date === state.selectedDay) ?? null)
    : null

  return (
    <ForgeContext.Provider value={{ state, dispatch, currentDay }}>
      {children}
    </ForgeContext.Provider>
  )
}

export function useForge() {
  const ctx = useContext(ForgeContext)
  if (!ctx) throw new Error('useForge must be used within ForgeProvider')
  return ctx
}
