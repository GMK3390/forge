'use client'

import { motion } from 'framer-motion'
import { X, Zap, Flame, TrendingUp, TrendingDown, DollarSign } from 'lucide-react'
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar'
import 'react-circular-progressbar/dist/styles.css'
import { METRICS } from '@/lib/metrics'
import {
  calcMetricProgress,
  calcDayProgress,
  calcDayXP,
  shortDayName,
  shortDate,
  formatCurrency,
} from '@/lib/utils'
import type { WeekData, StreakData } from '@/lib/types'

interface Props {
  week: WeekData
  streaks: StreakData[]
  dates: Date[]
  onClose: () => void
}

const LEVEL_XP = 500

export default function WeeklySummaryPanel({ week, streaks, dates, onClose }: Props) {
  const totalXP = week.totalXP + (week.bonusXP ?? 0)
  const level = Math.floor(totalXP / LEVEL_XP) + 1
  const xpInLevel = totalXP % LEVEL_XP
  const levelPct = Math.round((xpInLevel / LEVEL_XP) * 100)

  const totalSpent = week.spendEntries.reduce((s, e) => s + e.amount, 0)
  const budgetPct = Math.min(100, Math.round((totalSpent / week.weeklyBudget) * 100))
  const budgetRemaining = week.weeklyBudget - totalSpent

  const overallStreak = streaks.find((s) => s.metricId === 'overall')

  // Metric totals across the week
  const metricTotals = METRICS.map((m) => {
    let planned = 0
    let completed = 0
    for (const day of week.days) {
      const p = calcMetricProgress(day, m.id)
      planned += p.planned
      completed += p.completed
    }
    const pct = planned === 0 ? 0 : Math.round((completed / planned) * 100)
    const streak = streaks.find((s) => s.metricId === m.id)
    return { metric: m, planned, completed, pct, streak }
  })

  const activeMetrics = metricTotals.filter((m) => m.planned > 0)
  const sortedMetrics = [...activeMetrics].sort((a, b) => b.pct - a.pct)
  const wins = sortedMetrics.filter((m) => m.pct >= 80).slice(0, 3)
  const needsWork = sortedMetrics.filter((m) => m.pct < 50 && m.planned > 0).slice(-3).reverse()

  // Overall week score
  const totalPlanned = activeMetrics.reduce((s, m) => s + m.planned, 0)
  const totalCompleted = activeMetrics.reduce((s, m) => s + m.completed, 0)
  const weekScore = totalPlanned === 0 ? 0 : Math.round((totalCompleted / totalPlanned) * 100)
  const weekColor = weekScore >= 80 ? '#22c55e' : weekScore >= 50 ? '#eab308' : '#3b82f6'

  return (
    <motion.div
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 60 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      className="fixed right-0 top-0 z-40 flex h-full w-[420px] flex-col border-l border-slate-800 bg-[#0a0f1e] shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4 flex-shrink-0">
        <div>
          <div className="text-base font-bold text-white">Weekly Summary</div>
          <div className="text-xs text-slate-500 mt-0.5">
            {shortDate(dates[0])} – {shortDate(dates[6])}
          </div>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Hero — week score + XP */}
        <div className="px-6 py-6 border-b border-slate-800">
          <div className="flex items-center gap-6">
            {/* Week score dial */}
            <div className="w-28 h-28 flex-shrink-0">
              <CircularProgressbar
                value={weekScore}
                text={`${weekScore}%`}
                styles={buildStyles({
                  textSize: '18px',
                  pathColor: weekColor,
                  textColor: weekColor,
                  trailColor: '#1a2540',
                  pathTransitionDuration: 0.8,
                })}
              />
            </div>

            {/* XP + level */}
            <div className="flex-1 min-w-0">
              <div className="text-3xl font-black text-amber-400">{totalXP.toLocaleString()}</div>
              <div className="text-sm text-slate-400 mb-3">XP earned this week</div>

              <div className="flex items-center gap-2 mb-1.5">
                <span className="rounded bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">
                  LV {level}
                </span>
                <span className="text-xs text-slate-500">{xpInLevel} / {LEVEL_XP} to LV {level + 1}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300"
                  initial={{ width: 0 }}
                  animate={{ width: `${levelPct}%` }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                />
              </div>

              {overallStreak && overallStreak.currentStreak > 0 && (
                <div className="mt-2 flex items-center gap-1.5">
                  <Flame size={13} className="text-orange-400" />
                  <span className="text-xs font-bold text-orange-400">
                    {overallStreak.currentStreak}-day overall streak
                  </span>
                  {overallStreak.longestStreak > overallStreak.currentStreak && (
                    <span className="text-[10px] text-slate-600">
                      (best: {overallStreak.longestStreak})
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Day by day */}
        <div className="px-6 py-5 border-b border-slate-800">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 mb-4">
            Day by Day
          </p>
          <div className="grid grid-cols-7 gap-2">
            {week.days.map((day, i) => {
              const pct = calcDayProgress(day)
              const xp = calcDayXP(day)
              const color = pct >= 80 ? '#22c55e' : pct >= 50 ? '#eab308' : '#3b82f6'
              const isToday = day.date === new Date().toISOString().split('T')[0]
              return (
                <div key={day.date} className="flex flex-col items-center gap-1">
                  <span
                    className={`text-[9px] font-bold uppercase ${
                      isToday ? 'text-blue-400' : 'text-slate-600'
                    }`}
                  >
                    {shortDayName(dates[i]).slice(0, 2)}
                  </span>
                  <div className="w-10 h-10">
                    <CircularProgressbar
                      value={pct}
                      text={`${pct}%`}
                      styles={buildStyles({
                        textSize: '28px',
                        pathColor: color,
                        textColor: color,
                        trailColor: '#1a2540',
                      })}
                    />
                  </div>
                  <span className="text-[9px] text-amber-500 font-semibold">
                    {xp > 0 ? `+${xp}` : '–'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Wins & Needs Work */}
        {(wins.length > 0 || needsWork.length > 0) && (
          <div className="px-6 py-5 border-b border-slate-800 grid grid-cols-2 gap-4">
            {wins.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <TrendingUp size={12} className="text-green-400" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-green-400">
                    Crushing It
                  </span>
                </div>
                <div className="space-y-1.5">
                  {wins.map(({ metric, pct }) => (
                    <div key={metric.id} className="flex items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: metric.color }}
                      />
                      <span className="text-[11px] text-slate-300 truncate flex-1">
                        {metric.label}
                      </span>
                      <span className="text-[10px] font-bold" style={{ color: metric.color }}>
                        {pct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {needsWork.length > 0 && (
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <TrendingDown size={12} className="text-red-400" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-red-400">
                    Needs Work
                  </span>
                </div>
                <div className="space-y-1.5">
                  {needsWork.map(({ metric, pct }) => (
                    <div key={metric.id} className="flex items-center gap-2">
                      <span
                        className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: metric.color }}
                      />
                      <span className="text-[11px] text-slate-300 truncate flex-1">
                        {metric.label}
                      </span>
                      <span className="text-[10px] font-bold text-red-400">{pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Metric breakdown */}
        <div className="px-6 py-5 border-b border-slate-800">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 mb-4">
            Metric Breakdown
          </p>
          <div className="space-y-3">
            {metricTotals.map(({ metric, planned, completed, pct, streak }) => (
              <div key={metric.id}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2 w-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: metric.color }}
                    />
                    <span className="text-xs text-slate-300 truncate">{metric.label}</span>
                    {streak && streak.currentStreak > 0 && (
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <Flame size={10} className="text-orange-500" />
                        <span className="text-[10px] font-bold text-orange-500">
                          {streak.currentStreak}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                    <span className="text-[10px] text-slate-600">{completed}/{planned}</span>
                    <span
                      className="text-[10px] font-bold min-w-[32px] text-right"
                      style={{ color: planned === 0 ? '#475569' : metric.color }}
                    >
                      {planned === 0 ? '–' : `${pct}%`}
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: planned === 0 ? '#1e293b' : metric.color }}
                    initial={{ width: 0 }}
                    animate={{ width: planned === 0 ? '0%' : `${pct}%` }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Budget report */}
        <div className="px-6 py-5">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign size={13} className="text-yellow-400" />
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
              Budget Report
            </p>
          </div>

          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-400">Weekly budget</span>
            <span className="font-bold text-yellow-400">{formatCurrency(week.weeklyBudget)}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden mb-1">
            <motion.div
              className="h-full rounded-full"
              style={{
                backgroundColor:
                  budgetPct > 85 ? '#ef4444' : budgetPct > 60 ? '#eab308' : '#22c55e',
              }}
              initial={{ width: 0 }}
              animate={{ width: `${budgetPct}%` }}
              transition={{ duration: 0.7, delay: 0.2 }}
            />
          </div>
          <div className="flex justify-between text-[10px] mb-4">
            <span className="text-slate-500">Spent: {formatCurrency(totalSpent)}</span>
            <span className={budgetRemaining < 0 ? 'text-red-400 font-semibold' : 'text-slate-500'}>
              {budgetRemaining < 0
                ? `Over by ${formatCurrency(Math.abs(budgetRemaining))}`
                : `${formatCurrency(budgetRemaining)} remaining`}
            </span>
          </div>

          {week.spendEntries.length === 0 ? (
            <p className="text-xs text-slate-600 italic text-center py-2">No spend entries this week</p>
          ) : (
            <div className="space-y-2">
              {week.spendEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start gap-3 rounded-lg border border-slate-800 bg-[#0d1526] px-3 py-2.5"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-yellow-400">
                      {formatCurrency(entry.amount)}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{entry.justification}</div>
                  </div>
                  <div className="text-[10px] text-slate-600 flex-shrink-0">{entry.date}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
