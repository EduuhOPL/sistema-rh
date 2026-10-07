/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        app:     { bg: '#F1F4F9', surface: '#FFFFFF', raised: '#F8FAFC', sunk: '#E2E8F0' },
        line:    { DEFAULT: '#E2E8F0', strong: '#CBD5E1', subtle: '#F1F5F9' },
        ink:     { DEFAULT: '#0F172A', muted: '#475569', faint: '#94A3B8', reverse: '#FFFFFF' },
        accent:  { DEFAULT: '#1D4ED8', hover: '#1E40AF', soft: '#EFF6FF', on: '#FFFFFF' },
        ok:      { DEFAULT: '#059669', soft: '#ECFDF5', text: '#065F46' },
        warn:    { DEFAULT: '#D97706', soft: '#FFFBEB', text: '#92400E' },
        crit:    { DEFAULT: '#E11D48', soft: '#FFF1F2', text: '#9F1239' },
        nav:     { bg: '#0B0F17', text: '#94A3B8', active: '#161F2E',
                   'active-text': '#FFFFFF', line: '#1E293B', group: '#7C8BA1' },
      },
      fontFamily: {
        sans: ['Archivo', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: { DEFAULT: '8px', sm: '6px', md: '8px', lg: '12px', xl: '14px', '2xl': '16px' },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        sm: '0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.06)',
        md: '0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 2px 4px -2px rgba(15, 23, 42, 0.07)',
        lg: '0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.08)',
        glow: '0 0 15px -3px rgba(29, 78, 216, 0.3)',
      },
    },
  },
  plugins: [],
}
