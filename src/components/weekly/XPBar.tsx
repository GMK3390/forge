'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, ChevronLeft, ChevronRight, DollarSign, LogOut, User, Loader2, BarChart2 } from 'lucide-react'
import { useForge } from '@/store/forge-store'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toISODate } from '@/lib/utils'

interface Props {
  onSpendingOpen: () => void
  onSummaryOpen: () => void
}

const LEVEL_XP = 500

export default function XPBar({ onSpendingOpen, onSummaryOpen }: Props) {
  const { state, dispatch } = useForge()
  const { week, mode, syncing } = state
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const router = useRouter()

  const xp = week.totalXP + (week.bonusXP ?? 0)
  const level = Math.floor(xp / LEVEL_XP) + 1
  const xpInLevel = xp % LEVEL_XP
  const pct = Math.round((xpInLevel / LEVEL_XP) * 100)

  const weekStart = new Date(week.weekStart)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  async function navigateWeek(direction: 'prev' | 'next') {
    const target = new Date(week.weekStart)
    target.setDate(target.getDate() + (direction === 'next' ? 7 : -7))
    const weekStartStr = toISODate(target)

    // Fetch from Supabase for the target week
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    let savedWeek = undefined
    if (user) {
      const { data } = await supabase
        .from('weeks')
        .select('data')
        .eq('user_id', user.id)
        .eq('week_start', weekStartStr)
        .single()
      if (data?.data) savedWeek = data.data
    }
    dispatch({ type: 'NAVIGATE_WEEK', direction, savedWeek })
  }

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="sticky top-0 z-20 border-b border-slate-800 bg-[#080b14]/95 backdrop-blur px-6 py-3">
      <div className="flex items-center gap-4">
        {/* Logo */}
        <div className="flex items-center gap-2 mr-2">
          <Zap size={16} className="text-amber-400" />
          <span className="text-lg font-black tracking-tight text-white">FORGE</span>
          <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            LV{level}
          </span>
        </div>

        {/* Week nav */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigateWeek('prev')}
            className="rounded p-1 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs font-medium text-slate-400 min-w-[120px] text-center">
            {fmt(weekStart)} – {fmt(weekEnd)}
          </span>
          <button
            onClick={() => navigateWeek('next')}
            className="rounded p-1 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* XP bar */}
        <div className="flex flex-1 items-center gap-3">
          <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300"
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
          <span className="text-xs font-bold text-amber-400 min-w-[60px]">
            {xp} XP
          </span>
        </div>

        {/* Sync indicator */}
        {syncing && (
          <Loader2 size={14} className="animate-spin text-slate-600" />
        )}

        {/* Mode toggle */}
        <div className="flex items-center rounded-lg border border-slate-700 p-0.5">
          {(['planning', 'execution'] as const).map((m) => (
            <button
              key={m}
              onClick={() => dispatch({ type: 'SET_MODE', mode: m })}
              className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition-all ${
                mode === m
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Summary button */}
        <button
          onClick={onSummaryOpen}
          className="flex items-center gap-1.5 rounded-lg border border-blue-800/50 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-400 hover:bg-blue-500/20 transition-colors"
        >
          <BarChart2 size={13} />
          Summary
        </button>

        {/* Spending button */}
        <button
          onClick={onSpendingOpen}
          className="flex items-center gap-1.5 rounded-lg border border-yellow-800/50 bg-yellow-500/10 px-3 py-1.5 text-xs font-semibold text-yellow-400 hover:bg-yellow-500/20 transition-colors"
        >
          <DollarSign size={13} />
          Spending
        </button>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <User size={14} />
          </button>

          <AnimatePresence>
            {userMenuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-10 w-40 rounded-xl border border-slate-800 bg-[#0d1526] shadow-2xl overflow-hidden"
              >
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 px-4 py-3 text-xs text-slate-400 hover:bg-slate-800/60 hover:text-red-400 transition-colors"
                >
                  <LogOut size={13} />
                  Log out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* XP label row */}
      <div className="mt-1 flex items-center gap-1 pl-[92px]">
        <span className="text-[10px] text-slate-600">
          {xpInLevel} / {LEVEL_XP} XP to Level {level + 1}
        </span>
      </div>
    </div>
  )
}
