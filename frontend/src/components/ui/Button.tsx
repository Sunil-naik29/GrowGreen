import * as React from 'react'
import { cn } from '../../lib/cn'

type Variant = 'primary' | 'ghost' | 'outline'
type Size = 'sm' | 'md' | 'lg'

export default function Button({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
}) {
  return (
    <button
      className={cn(
        'relative inline-flex items-center justify-center gap-2 rounded-xl font-medium outline-none transition-all duration-300 ease-springy active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60',
        size === 'sm' && 'h-9 px-3 text-sm',
        size === 'md' && 'h-11 px-4 text-sm',
        size === 'lg' && 'h-12 px-5 text-base',
        variant === 'primary' &&
          'bg-neon-green/15 text-white shadow-neon ring-1 ring-neon-green/35 hover:bg-neon-green/20 hover:ring-neon-cyan/35',
        variant === 'outline' &&
          'bg-white/5 text-white ring-1 ring-white/12 hover:bg-white/8 hover:ring-neon-cyan/25',
        variant === 'ghost' && 'bg-transparent text-white/90 hover:bg-white/6',
        className
      )}
      {...props}
    />
  )
}

