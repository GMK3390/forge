'use client'

import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, Flame } from 'lucide-react'
import type { XPToast as XPToastType } from '@/lib/types'

interface Props {
  toasts: XPToastType[]
  onDismiss: (id: string) => void
}

export default function XPToastContainer({ toasts, onDismiss }: Props) {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col-reverse gap-2 items-end pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <XPToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function XPToastItem({
  toast,
  onDismiss,
}: {
  toast: XPToastType
  onDismiss: (id: string) => void
}) {
  useEffect(() => {
    const t = setTimeout(() => onDismiss(toast.id), 3500)
    return () => clearTimeout(t)
  }, [toast.id, onDismiss])

  return (
    <motion.div
      initial={{ opacity: 0, x: 60, scale: 0.85 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 60, scale: 0.85 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      className="flex items-center gap-3 rounded-xl border px-4 py-3 shadow-2xl"
      style={{
        borderColor: toast.isStreak ? '#c2410c55' : '#92400e55',
        backgroundColor: toast.isStreak ? '#1c0a00' : '#1a1200',
      }}
    >
      {toast.isStreak ? (
        <Flame size={18} className="text-orange-400 flex-shrink-0" />
      ) : (
        <Zap size={18} className="text-amber-400 flex-shrink-0" />
      )}
      <div>
        <div
          className="text-sm font-black"
          style={{ color: toast.isStreak ? '#fb923c' : '#fbbf24' }}
        >
          +{toast.xp} XP
        </div>
        <div className="text-xs text-slate-400">{toast.message}</div>
      </div>
    </motion.div>
  )
}
