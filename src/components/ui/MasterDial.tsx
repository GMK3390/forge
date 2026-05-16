'use client'

import { CircularProgressbar, buildStyles } from 'react-circular-progressbar'
import 'react-circular-progressbar/dist/styles.css'

interface Props {
  pct: number
  xp: number
  size?: 'sm' | 'lg'
}

export default function MasterDial({ pct, xp, size = 'lg' }: Props) {
  const dim = size === 'lg' ? 'w-32 h-32' : 'w-20 h-20'
  const color =
    pct >= 80 ? '#22c55e' : pct >= 50 ? '#eab308' : '#3b82f6'

  return (
    <div className="flex flex-col items-center gap-2">
      <div className={dim}>
        <CircularProgressbar
          value={pct}
          text={`${pct}%`}
          styles={buildStyles({
            textSize: '18px',
            pathColor: color,
            textColor: color,
            trailColor: '#1a2540',
            pathTransitionDuration: 0.6,
          })}
        />
      </div>
      <div className="text-center">
        <div className="text-xs text-slate-400">Day Score</div>
        <div className="text-sm font-bold text-amber-400">+{xp} XP</div>
      </div>
    </div>
  )
}
