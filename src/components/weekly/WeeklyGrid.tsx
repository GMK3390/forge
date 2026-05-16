'use client'

import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useForge } from '@/store/forge-store'
import { getWeekDates, toISODate } from '@/lib/utils'
import DayColumn from './DayColumn'
import XPBar from './XPBar'
import SpendingPanel from './SpendingPanel'
import MetricLegend from './MetricLegend'
import DayDetailPanel from './DayDetailPanel'

export default function WeeklyGrid() {
  const { state } = useForge()
  const [spendingOpen, setSpendingOpen] = useState(false)
  const [detailDate, setDetailDate] = useState<string | null>(null)

  const weekStart = new Date(state.week.weekStart)
  const dates = getWeekDates(weekStart)
  const todayStr = toISODate(new Date())

  const detailDay = detailDate
    ? state.week.days.find((d) => d.date === detailDate) ?? null
    : null
  const detailDateObj = detailDate
    ? dates[state.week.days.findIndex((d) => d.date === detailDate)]
    : null

  function openDetail(date: string) {
    // close spending if open, then open detail
    setSpendingOpen(false)
    setDetailDate((prev) => (prev === date ? null : date))
  }

  function openSpending() {
    setDetailDate(null)
    setSpendingOpen(true)
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <XPBar onSpendingOpen={openSpending} />

      <div className="flex flex-1 overflow-hidden">
        {/* Metric legend sidebar */}
        <MetricLegend week={state.week} />

        {/* 7-column day grid */}
        <div className="flex flex-1 overflow-x-auto overflow-y-auto">
          <div
            className="grid min-w-max flex-1"
            style={{ gridTemplateColumns: 'repeat(7, minmax(120px, 1fr))' }}
          >
            {state.week.days.map((day, i) => (
              <div
                key={day.date}
                className={`border-r border-slate-800/60 ${i === 6 ? 'border-r-0' : ''}`}
              >
                <DayColumn
                  day={day}
                  dateObj={dates[i]}
                  isToday={day.date === todayStr}
                  onOpenDetail={() => openDetail(day.date)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Day detail panel */}
      <AnimatePresence>
        {detailDay && detailDateObj && (
          <DayDetailPanel
            key={detailDate}
            day={detailDay}
            dateObj={detailDateObj}
            onClose={() => setDetailDate(null)}
          />
        )}
      </AnimatePresence>

      {/* Spending panel */}
      <AnimatePresence>
        {spendingOpen && (
          <SpendingPanel onClose={() => setSpendingOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  )
}
