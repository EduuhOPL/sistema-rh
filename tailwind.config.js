/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        app:     { bg: '#EEF1F6', surface: '#FFFFFF', raised: '#F6F8FB', sunk: '#E7EBF3' },
        line:    { DEFAULT: '#DCE2EC', strong: '#C2CBDB' },
        ink:     { DEFAULT: '#111725', muted: '#586479', faint: '#7C879B' },
        accent:  { DEFAULT: '#3A56D4', hover: '#2C44B4', soft: '#E7EAFB', on: '#FFFFFF' },
        ok:      { DEFAULT: '#0E6B4D', soft: '#E3F3EC' },
        warn:    { DEFAULT: '#8A5300', soft: '#FBF0DE' },
        crit:    { DEFAULT: '#A32A26', soft: '#FAEAE9' },
        nav:     { bg: '#141B26', text: '#A4B0C4', active: '#1F2A3D',
                   'active-text': '#9FB2FF', line: '#212B3B', group: '#6C7A91' },
      },
      fontFamily: {
        sans: ['Archivo', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { DEFAULT: '10px', sm: '7px', xl: '10px', '2xl': '14px' },
      boxShadow: {
        sm: '0 1px 2px rgba(17,23,37,.06)',
        lg: '0 10px 30px -20px rgba(17,23,37,.6)',
      },
    },
  },
  plugins: [],
}
