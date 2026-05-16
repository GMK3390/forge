'use client'

import { CircularProgressbar, buildStyles } from 'react-circular-progressbar'
import 'react-circular-progressbar/dist/styles.css'
import type { Metric } from '@/lib/types'

interface Props {
  metric: Metric
  pct: number
  completed: number
  planned: number
  size?: 'sm' | 'md' | 'lg'
}

const sizes = {
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
}

const labelSizes = {
  sm: 'text-[9px]',
  md: 'text-[10px]',
  lg: 'text-xs',
}

export default function MetricDial({ metric, pct, completed, planned, size = 'md' }: Props) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={sizes[size]}>
        <CircularProgressbar
          value={pct}
          text={`${pct}%`}
          styles={buildStyles({
            textSize: '22px',
            pathColor: metric.color,
            textColor: metric.color,
            trailColor: '#1a2540',
            pathTransitionDuration: 0.5,
          })}
        />
      </div>
      <span
        className={`font-semibold text-center leading-tight ${labelSizes[size]}`}
        style={{ color: metric.color }}
      >
        {metric.label}
      </span>
      {size !== 'sm' && (
        <span className="text-[10px] text-slate-500">
          {completed}/{planned} blocks
        </span>
      )}
    </div>
  )
}
