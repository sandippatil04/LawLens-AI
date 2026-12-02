export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--c-surface-2) / <alpha-value>)',
        border: 'rgb(var(--c-border) / <alpha-value>)',
        text: 'rgb(var(--c-text) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        accent: 'rgb(var(--c-accent) / <alpha-value>)',
        'accent-soft': 'rgb(var(--c-accent-soft) / <alpha-value>)',
        'accent-fg': 'rgb(var(--c-accent-fg) / <alpha-value>)',
        navy: {
          950: 'rgb(var(--c-bg) / <alpha-value>)',
          900: 'rgb(var(--c-surface) / <alpha-value>)',
          800: 'rgb(var(--c-surface-2) / <alpha-value>)',
          700: 'rgb(var(--c-border) / <alpha-value>)',
          600: 'rgb(var(--c-border) / <alpha-value>)',
          500: 'rgb(var(--c-muted) / <alpha-value>)',
        },
        skyline: {
          50: 'rgb(var(--c-accent-soft) / <alpha-value>)',
          100: 'rgb(var(--c-accent-soft) / <alpha-value>)',
          200: 'rgb(var(--c-accent-soft) / <alpha-value>)',
          300: 'rgb(var(--c-accent) / <alpha-value>)',
          400: 'rgb(var(--c-accent) / <alpha-value>)',
          500: 'rgb(var(--c-accent) / <alpha-value>)',
          600: 'rgb(var(--c-accent) / <alpha-value>)',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'serif'],
        body: ['Plus Jakarta Sans', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgb(var(--c-text) / .06), 0 8px 24px -8px rgb(var(--c-text) / .12)',
        glow: '0 0 0 1px rgb(var(--c-accent) / .22), 0 8px 30px -6px rgb(var(--c-accent) / .18)',
        soft: '0 1px 2px rgb(var(--c-text) / .04), 0 8px 24px -12px rgb(var(--c-text) / .12)',
      },
      borderRadius: { xl2: '1.25rem' },
    },
  },
  plugins: [],
}
