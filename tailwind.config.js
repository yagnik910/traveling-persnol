/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: v('surface'),
        card: v('card'),
        muted: v('muted'),
        primary: { DEFAULT: '#2563EB', hover: '#1D4ED8', soft: v('primary-soft'), fg: v('primary-fg') },
        ink: { DEFAULT: v('ink'), soft: v('ink-soft') },
        line: v('line'),
        success: '#16A34A',
        danger: '#DC2626',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,0.04), 0 4px 16px rgba(15,23,42,0.05)',
      },
    },
  },
  plugins: [],
};
