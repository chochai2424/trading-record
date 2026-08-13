/** @type {import('tailwindcss').Config} */
// Dark "OLED" fintech theme tokens (see BUILD-PLAN / CLAUDE.md section 7).
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0B0F14', // near-black canvas
        surface: '#141A22', // cards / panels
        border: '#223042',
        text: '#E6EDF3',
        muted: '#8A97A6',
        profit: '#26A69A', // gains (green)
        loss: '#EF5350', // losses (red)
        accent: '#3B82F6', // neutral data / lines (blue)
        highlight: '#D97706', // emphasis (amber)
      },
      fontFamily: {
        sans: ['"Fira Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Fira Code"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
