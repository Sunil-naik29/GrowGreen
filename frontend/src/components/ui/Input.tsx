import * as React from 'react'
import { cn } from '../../lib/cn'

export default function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-11 w-full rounded-xl border border-white/10 bg-bg-900/70 px-4 text-sm text-white/90 outline-none transition-all duration-300 ease-springy placeholder:text-white/35 focus:border-neon-cyan/35 focus:ring-2 focus:ring-neon-cyan/10',
        className
      )}
      {...props}
    />
  )
}

