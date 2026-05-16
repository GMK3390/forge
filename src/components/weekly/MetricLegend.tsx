'use client'

import { METRICS } from '@/lib/metrics'
import { calcMetricProgress, calcDayXP } from '@/lib/utils'
import { useForge } from '@/store/forge-store'
import { Zap, Flame } from 'lucide-react'

export default function MetricLegend() {
  const { state } = useForge()
  const { week, streaks } = state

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

  const weekXP = week.days.reduce((s, d) => s + calcDayXP(d), 0) + (week.bonusXP ?? 0)
  const overallStreak = streaks.find((s) => s.metricId === 'overall')

  return (
    <div className="w-48 flex-shrink-0 border-r border-slate-800 bg-[#080b14] overflow-y-auto">
      <div className="sticky top-0 bg-[#080b14] border-b border-slate-800 px-4 py-3 space-y-1">
        <div className="flex items-center gap-1.5">
          <Zap size={13} className="text-amber-400" />
          <span className="text-xs font-bold text-amber-400">{weekXP} XP this week</span>
        </div>
        {overallStreak && overallStreak.currentStreak > 0 && (
          <div className="flex items-center gap-1.5">
            <Flame size={12} className="text-orange-400" />
            <span className="text-[11px] font-semibold text-orange-400">
              {overallStreak.currentStreak}-day overall streak
            </span>
          </div>
        )}
      </div>

      <div className="px-3 py-4 space-y-4">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
          Metrics
        </p>
        {metricTotals.map(({ metric, planned, completed, pct, streak }) => (
          <div key={metric.id}>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="h-2 w-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: metric.color }}
                />
                <span className="text-[11px] font-medium text-slate-300 leading-tight truncate">
                  {metric.label}
                </span>
              </div>
              <span className="text-[10px] font-bold ml-1 flex-shrink-0" style={{ color: metric.color }}>
                {pct}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: metric.color }}
              />
            </div>
            <div className="mt-0.5 flex items-center justify-between">
              <span className="text-[9px] text-slate-600">
                {completed}/{planned} blocks
              </span>
              {streak && streak.currentStreak > 0 && (
                <div className="flex items-center gap-0.5">
                  <Flame size={9} className="text-orange-500" />
                  <span className="text-[9px] font-bold text-orange-500">
                    {streak.currentStreak}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
