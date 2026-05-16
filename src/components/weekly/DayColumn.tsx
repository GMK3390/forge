'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { METRIC_MAP } from '@/lib/metrics'
import { formatHour, shortDayName, shortDate, calcDayProgress, calcDayXP } from '@/lib/utils'
import { useForge } from '@/store/forge-store'
import type { TimeBlock, DayData } from '@/lib/types'
import BlockModal from './BlockModal'
import MasterDial from '../ui/MasterDial'

interface Props {
  day: DayData
  dateObj: Date
  isToday: boolean
  onOpenDetail: () => void
}

const VISIBLE_HOURS = Array.from({ length: 24 }, (_, i) => i)

export default function DayColumn({ day, dateObj, isToday, onOpenDetail }: Props) {
  const { state, dispatch } = useForge()
  const [activeBlock, setActiveBlock] = useState<TimeBlock | null>(null)

  const pct = calcDayProgress(day)
  const xp = calcDayXP(day)

  function handleBlockSave(updated: TimeBlock) {
    dispatch({ type: 'UPDATE_BLOCK', date: day.date, block: updated })
  }

  return (
    <>
      <div className="flex flex-col min-w-0">
        {/* Day header — click to open detail panel */}
        <button
          onClick={onOpenDetail}
          className={`sticky top-0 z-10 flex w-full flex-col items-center gap-1 py-3 border-b border-slate-800 bg-[#080b14] transition-colors hover:bg-slate-900/60 ${
            isToday ? 'border-b-blue-500' : ''
          }`}
        >
          <span
            className={`text-xs font-bold uppercase tracking-wider ${
              isToday ? 'text-blue-400' : 'text-slate-500'
            }`}
          >
            {shortDayName(dateObj)}
          </span>
          <span
            className={`text-sm font-semibold ${isToday ? 'text-white' : 'text-slate-400'}`}
          >
            {shortDate(dateObj)}
          </span>
          <MasterDial pct={pct} xp={xp} size="sm" />
          <span className="text-[9px] text-slate-700 mt-0.5">tap for dials</span>
        </button>

        {/* Hour blocks */}
        <div className="flex flex-col">
          {VISIBLE_HOURS.map((hour) => {
            const block = day.blocks[hour]
            const metric = block.metricId ? METRIC_MAP[block.metricId] : null

            return (
              <motion.button
                key={hour}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveBlock(block)}
                className={`relative flex min-h-[40px] w-full items-start border-b border-slate-800/60 px-1.5 py-1 text-left transition-colors ${
                  metric
                    ? 'bg-opacity-10 hover:bg-opacity-20'
                    : 'hover:bg-slate-800/30'
                }`}
                style={
                  metric
                    ? {
                        backgroundColor: `${metric.color}12`,
                        borderLeftColor: metric.color,
                        borderLeftWidth: 3,
                      }
                    : {}
                }
              >
                <span className="mr-1 text-[9px] leading-tight text-slate-600 min-w-[28px]">
                  {formatHour(hour)}
                </span>
                {metric && (
                  <div className="flex flex-1 items-center justify-between min-w-0">
                    <span
                      className="truncate text-[10px] font-medium leading-tight"
                      style={{ color: metric.color }}
                    >
                      {metric.label}
                    </span>
                    {block.completed && (
                      <Check size={10} className="flex-shrink-0 ml-1" style={{ color: metric.color }} />
                    )}
                  </div>
                )}
              </motion.button>
            )
          })}
        </div>

        {/* Diet log row */}
        <div className="border-t border-slate-700 px-2 py-2">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] font-semibold text-green-400">Diet Log</span>
            <button
              onClick={() =>
                dispatch({
                  type: 'UPDATE_DIET',
                  date: day.date,
                  text: day.dietLog.text,
                  completed: !day.dietLog.completed,
                })
              }
              className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                day.dietLog.completed
                  ? 'border-green-500 bg-green-500/20'
                  : 'border-slate-700'
              }`}
            >
              {day.dietLog.completed && <Check size={10} className="text-green-400" />}
            </button>
          </div>
          <textarea
            className="w-full rounded border border-slate-800 bg-transparent px-1.5 py-1 text-[10px] text-slate-400 placeholder-slate-700 focus:outline-none focus:border-green-800 resize-none"
            rows={2}
            placeholder="What did you eat?"
            value={day.dietLog.text}
            onChange={(e) =>
              dispatch({
                type: 'UPDATE_DIET',
                date: day.date,
                text: e.target.value,
                completed: day.dietLog.completed,
              })
            }
          />
        </div>
      </div>

      <BlockModal
        block={activeBlock}
        onClose={() => setActiveBlock(null)}
        onSave={handleBlockSave}
        mode={state.mode}
      />
    </>
  )
}
