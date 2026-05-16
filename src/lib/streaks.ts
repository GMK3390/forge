import type { StreakData } from './types'
import { createClient } from './supabase/client'

export const MILESTONE_BONUSES: Record<number, number> = {
  3: 25,
  7: 50,
  14: 100,
  30: 200,
}

export const MILESTONE_LABELS: Record<number, string> = {
  3: '3-Day',
  7: '7-Day',
  14: '14-Day',
  30: '30-Day',
}

export async function loadStreaks(): Promise<StreakData[]> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', user.id)

  if (!data) return []

  return data.map((row) => ({
    metricId: row.metric_id,
    currentStreak: row.current_streak,
    longestStreak: row.longest_streak,
    lastCompletedDate: row.last_completed_date,
  }))
}

export async function updateStreak(
  metricId: string,
  date: string
): Promise<{ streak: StreakData; newMilestones: number[] }> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const fallback: StreakData = {
    metricId,
    currentStreak: 0,
    longestStreak: 0,
    lastCompletedDate: null,
  }
  if (!user) return { streak: fallback, newMilestones: [] }

  const { data: existing } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', user.id)
    .eq('metric_id', metricId)
    .single()

  const prevStreak = existing?.current_streak ?? 0
  const lastDate: string | null = existing?.last_completed_date ?? null
  const longestStreak = existing?.longest_streak ?? 0

  let newStreak = prevStreak

  if (lastDate === date) {
    // Already counted today — no change
    newStreak = prevStreak
  } else if (lastDate) {
    const last = new Date(lastDate)
    const today = new Date(date)
    const diffDays = Math.round(
      (today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
    )
    newStreak = diffDays === 1 ? prevStreak + 1 : 1
  } else {
    newStreak = 1
  }

  const newLongest = Math.max(longestStreak, newStreak)

  await supabase.from('streaks').upsert(
    {
      user_id: user.id,
      metric_id: metricId,
      current_streak: newStreak,
      longest_streak: newLongest,
      last_completed_date: date,
    },
    { onConflict: 'user_id,metric_id' }
  )

  const newMilestones = Object.keys(MILESTONE_BONUSES)
    .map(Number)
    .filter((m) => newStreak >= m && prevStreak < m)

  return {
    streak: {
      metricId,
      currentStreak: newStreak,
      longestStreak: newLongest,
      lastCompletedDate: date,
    },
    newMilestones,
  }
}
