import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          950: '#06060a',
          900: '#0b0b12',
          800: '#111123',
        },
        neon: {
          green: '#35ff8f',
          cyan: '#2ee9ff',
          violet: '#a78bfa',
        },
        card: {
          DEFAULT: 'rgba(255,255,255,0.06)',
          border: 'rgba(255,255,255,0.10)',
        },
      },
      boxShadow: {
        neon: '0 0 0 1px rgba(53,255,143,0.35), 0 0 24px rgba(46,233,255,0.16)',
      },
      backgroundImage: {
        'radial-glow':
          'radial-gradient(900px circle at 10% 10%, rgba(53,255,143,0.16), transparent 45%), radial-gradient(900px circle at 80% 20%, rgba(46,233,255,0.12), transparent 40%), radial-gradient(1200px circle at 50% 90%, rgba(167,139,250,0.10), transparent 45%)',
      },
      transitionTimingFunction: {
        'springy': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
} satisfies Config

