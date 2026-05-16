'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { DollarSign, Plus, Trash2, X } from 'lucide-react'
import { useForge } from '@/store/forge-store'
import { formatCurrency } from '@/lib/utils'
import type { SpendEntry } from '@/lib/types'

interface Props {
  onClose: () => void
}

export default function SpendingPanel({ onClose }: Props) {
  const { state, dispatch } = useForge()
  const { week } = state
  const [amount, setAmount] = useState('')
  const [justification, setJustification] = useState('')
  const [budgetInput, setBudgetInput] = useState(String(week.weeklyBudget))

  const totalSpent = week.spendEntries.reduce((s, e) => s + e.amount, 0)
  const remaining = week.weeklyBudget - totalSpent
  const pct = Math.min(100, Math.round((totalSpent / week.weeklyBudget) * 100))

  function addEntry() {
    const amt = parseFloat(amount)
    if (!amt || !justification.trim()) return
    const entry: SpendEntry = {
      id: Date.now().toString(),
      amount: amt,
      justification: justification.trim(),
      date: new Date().toISOString().split('T')[0],
    }
    dispatch({ type: 'ADD_SPEND', entry })
    setAmount('')
    setJustification('')
  }

  function saveBudget() {
    const amt = parseFloat(budgetInput)
    if (!isNaN(amt) && amt > 0) dispatch({ type: 'SET_BUDGET', amount: amt })
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="fixed right-0 top-0 z-40 flex h-full w-80 flex-col border-l border-slate-800 bg-[#0a0f1e] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2">
          <DollarSign size={16} className="text-yellow-400" />
          <span className="font-semibold text-slate-200">Weekly Spending</span>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300">
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Budget bar */}
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-400">Budget</span>
            <span className="font-semibold text-yellow-400">{formatCurrency(week.weeklyBudget)}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{
                backgroundColor: pct > 85 ? '#ef4444' : pct > 60 ? '#eab308' : '#22c55e',
              }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.6 }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-slate-500">
            <span>Spent: {formatCurrency(totalSpent)}</span>
            <span className={remaining < 0 ? 'text-red-400' : 'text-slate-400'}>
              {remaining < 0 ? 'Over by ' : 'Left: '}{formatCurrency(Math.abs(remaining))}
            </span>
          </div>
        </div>

        {/* Budget editor */}
        <div className="flex gap-2">
          <input
            type="number"
            className="flex-1 rounded border border-slate-700 bg-[#0d1526] px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-yellow-700"
            placeholder="Weekly budget $"
            value={budgetInput}
            onChange={(e) => setBudgetInput(e.target.value)}
          />
          <button
            onClick={saveBudget}
            className="rounded bg-yellow-600/20 border border-yellow-700 px-3 py-1.5 text-xs text-yellow-400 hover:bg-yellow-600/30 transition-colors"
          >
            Set
          </button>
        </div>

        {/* Add entry */}
        <div className="rounded-xl border border-slate-800 bg-[#0d1526] p-4 space-y-3">
          <p className="text-xs font-semibold text-slate-400">Log a spend</p>
          <input
            type="number"
            className="w-full rounded border border-slate-700 bg-transparent px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-yellow-700 placeholder-slate-600"
            placeholder="Amount ($)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <textarea
            className="w-full rounded border border-slate-700 bg-transparent px-3 py-2 text-xs text-slate-300 placeholder-slate-600 focus:outline-none focus:border-yellow-700 resize-none"
            rows={2}
            placeholder="Justify this spend..."
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
          />
          <button
            onClick={addEntry}
            disabled={!amount || !justification.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-yellow-600 py-2 text-xs font-semibold text-black hover:bg-yellow-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus size={12} /> Add Entry
          </button>
        </div>

        {/* Entry list */}
        <div className="space-y-2">
          {week.spendEntries.length === 0 && (
            <p className="text-center text-xs text-slate-600 py-4">No spend entries yet</p>
          )}
          <AnimatePresence>
            {week.spendEntries.map((entry) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="flex items-start gap-3 rounded-lg border border-slate-800 bg-[#0d1526] p-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-yellow-400">{formatCurrency(entry.amount)}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{entry.justification}</div>
                  <div className="text-[10px] text-slate-600 mt-1">{entry.date}</div>
                </div>
                <button
                  onClick={() => dispatch({ type: 'REMOVE_SPEND', id: entry.id })}
                  className="text-slate-600 hover:text-red-400 transition-colors flex-shrink-0"
                >
                  <Trash2 size={13} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
