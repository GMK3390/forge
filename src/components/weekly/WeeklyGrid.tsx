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
import WeeklySummaryPanel from './WeeklySummaryPanel'
import XPToastContainer from '@/components/ui/XPToast'

export default function WeeklyGrid() {
  const { state, toasts, dismissToast } = useForge()
  const [spendingOpen, setSpendingOpen] = useState(false)
  const [summaryOpen, setSummaryOpen] = useState(false)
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

  function closeAll() {
    setSpendingOpen(false)
    setSummaryOpen(false)
    setDetailDate(null)
  }

  function openDetail(date: string) {
    closeAll()
    setDetailDate((prev) => (prev === date ? null : date))
  }

  function openSpending() {
    closeAll()
    setSpendingOpen(true)
  }

  function openSummary() {
    closeAll()
    setSummaryOpen(true)
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <XPBar onSpendingOpen={openSpending} onSummaryOpen={openSummary} />

      <div className="flex flex-1 overflow-hidden">
        <MetricLegend />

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

      <AnimatePresence>
        {spendingOpen && (
          <SpendingPanel onClose={() => setSpendingOpen(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {summaryOpen && (
          <WeeklySummaryPanel
            week={state.week}
            streaks={state.streaks}
            dates={dates}
            onClose={() => setSummaryOpen(false)}
          />
        )}
      </AnimatePresence>

      <XPToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
