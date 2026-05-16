'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { METRICS } from '@/lib/metrics'
import { formatHour } from '@/lib/utils'
import type { TimeBlock, MetricId } from '@/lib/types'

interface Props {
  block: TimeBlock | null
  onClose: () => void
  onSave: (block: TimeBlock) => void
  mode: 'planning' | 'execution'
}

export default function BlockModal({ block, onClose, onSave, mode }: Props) {
  const [metricId, setMetricId] = useState<MetricId | null>(null)
  const [note, setNote] = useState('')
  const [completed, setCompleted] = useState(false)

  useEffect(() => {
    if (block) {
      setMetricId(block.metricId)
      setNote(block.note)
      setCompleted(block.completed)
    }
  }, [block])

  if (!block) return null

  function handleSave() {
    if (!block) return
    onSave({ ...block, metricId, note, completed })
    onClose()
  }

  function handleClear() {
    if (!block) return
    onSave({ ...block, metricId: null, note: '', completed: false })
    onClose()
  }

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.92 }}
          transition={{ duration: 0.18 }}
          className="relative w-[360px] rounded-2xl border border-slate-700 bg-[#0d1526] p-6 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute right-4 top-4 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <X size={18} />
          </button>

          <h3 className="mb-1 text-sm font-semibold text-slate-300">
            {formatHour(block.hour)} – {formatHour(block.hour + 1)}
          </h3>
          <p className="mb-4 text-xs text-slate-500">Assign this block to a metric</p>

          <div className="mb-4 grid grid-cols-2 gap-2">
            {METRICS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMetricId(m.id)}
                className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all"
                style={{
                  borderColor: metricId === m.id ? m.color : '#1e2d4a',
                  backgroundColor: metricId === m.id ? `${m.color}18` : 'transparent',
                  color: metricId === m.id ? m.color : '#94a3b8',
                }}
              >
                <span
                  className="h-2 w-2 flex-shrink-0 rounded-full"
                  style={{ backgroundColor: m.color }}
                />
                {m.label}
              </button>
            ))}
          </div>

          <textarea
            className="mb-4 w-full rounded-lg border border-slate-700 bg-[#0a1020] px-3 py-2 text-xs text-slate-300 placeholder-slate-600 focus:border-slate-500 focus:outline-none resize-none"
            rows={2}
            placeholder="Add a note (optional)..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          {mode === 'execution' && metricId && (
            <label className="mb-4 flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
                className="rounded"
              />
              Mark as completed
            </label>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="flex-1 rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
            >
              Save
            </button>
            {block.metricId && (
              <button
                onClick={handleClear}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-400 hover:text-slate-200 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
