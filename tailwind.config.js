/** @type {import('tailwindcss').Config} */
// "Dime by KKP" luxury dark/green skin — tokens per DESIGN.md.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        dime: '#5EF490', // brand mint — primary, profit, active nav, glow
        'dime-deep': '#37D879', // gradient end for buttons/active states
        'dime-soft': 'rgba(94,244,144,0.14)', // tinted fills, chips, icon bg
        bg: '#0A0C0A', // canvas (near-black)
        bg2: '#0E110F', // input wells
        surface: 'rgba(255,255,255,0.035)', // glass cards over ambient bg
        border: 'rgba(255,255,255,0.08)', // hairline borders
        text: '#F3F6F3',
        muted: '#9AA4A0',
        profit: '#5EF490', // gains
        loss: '#FF6B7A', // losses
        accent: '#5EF490', // alias → mint (neutral data/lines)
        highlight: '#F4C15E', // amber — Sell accent / emphasis
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glass: '0 1px 0 0 rgba(255,255,255,0.06) inset, 0 20px 40px -24px rgba(0,0,0,0.8)',
        glow: '0 0 0 1px rgba(94,244,144,0.35), 0 10px 30px -8px rgba(94,244,144,0.45)',
      },
    },
  },
  plugins: [],
}
