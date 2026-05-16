'use client'

import { motion } from 'framer-motion'
import { X, Zap, Check } from 'lucide-react'
import { METRICS, METRIC_MAP } from '@/lib/metrics'
import {
  calcMetricProgress,
  calcDayProgress,
  calcDayXP,
  shortDayName,
  shortDate,
  formatHour,
} from '@/lib/utils'
import type { DayData } from '@/lib/types'
import MetricDial from '@/components/ui/MetricDial'
import MasterDial from '@/components/ui/MasterDial'

interface Props {
  day: DayData
  dateObj: Date
  onClose: () => void
}

export default function DayDetailPanel({ day, dateObj, onClose }: Props) {
  const pct = calcDayProgress(day)
  const xp = calcDayXP(day)

  const assignedBlocks = day.blocks.filter((b) => b.metricId !== null)

  return (
    <motion.div
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 60 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      className="fixed right-0 top-0 z-40 flex h-full w-[360px] flex-col border-l border-slate-800 bg-[#0a0f1e] shadow-2xl overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4 sticky top-0 bg-[#0a0f1e] z-10">
        <div>
          <div className="text-base font-bold text-white">
            {shortDayName(dateObj)}, {shortDate(dateObj)}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <Zap size={12} className="text-amber-400" />
            <span className="text-xs font-semibold text-amber-400">{xp} XP earned</span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-slate-500 hover:text-slate-300 transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex flex-col gap-6 px-6 py-6">
        {/* Master dial */}
        <div className="flex justify-center">
          <MasterDial pct={pct} xp={xp} size="lg" />
        </div>

        {/* Divider */}
        <div className="border-t border-slate-800" />

        {/* 8 metric dials in 4×2 grid */}
        <div>
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
            Metric Breakdown
          </p>
          <div className="grid grid-cols-4 gap-4">
            {METRICS.map((metric) => {
              const { planned, completed, pct: mPct } = calcMetricProgress(day, metric.id)
              return (
                <MetricDial
                  key={metric.id}
                  metric={metric}
                  pct={mPct}
                  completed={completed}
                  planned={planned}
                  size="sm"
                />
              )
            })}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-slate-800" />

        {/* Diet log */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
              Diet Log
            </p>
            <div className="flex items-center gap-1.5">
              {day.dietLog.completed ? (
                <>
                  <Check size={12} className="text-green-400" />
                  <span className="text-[10px] text-green-400 font-medium">+10 XP</span>
                </>
              ) : (
                <span className="text-[10px] text-slate-600">Not logged</span>
              )}
            </div>
          </div>
          {day.dietLog.text ? (
            <p className="rounded-lg border border-slate-800 bg-[#0d1526] px-3 py-2.5 text-xs text-slate-300 leading-relaxed">
              {day.dietLog.text}
            </p>
          ) : (
            <p className="text-xs text-slate-600 italic">No diet entry yet.</p>
          )}
        </div>

        {/* Divider */}
        {assignedBlocks.length > 0 && <div className="border-t border-slate-800" />}

        {/* Assigned blocks list */}
        {assignedBlocks.length > 0 && (
          <div>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
              Scheduled Blocks
            </p>
            <div className="space-y-1.5">
              {assignedBlocks.map((block) => {
                const metric = METRIC_MAP[block.metricId!]
                return (
                  <div
                    key={block.id}
                    className="flex items-center gap-3 rounded-lg px-3 py-2"
                    style={{ backgroundColor: `${metric.color}10`, borderLeft: `3px solid ${metric.color}` }}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: metric.color }}
                        >
                          {metric.label}
                        </span>
                        <span className="text-[10px] text-slate-500 flex-shrink-0">
                          {formatHour(block.hour)}
                        </span>
                      </div>
                      {block.note && (
                        <p className="text-[10px] text-slate-500 mt-0.5 truncate">{block.note}</p>
                      )}
                    </div>
                    {block.completed && (
                      <Check size={12} style={{ color: metric.color }} className="flex-shrink-0" />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
