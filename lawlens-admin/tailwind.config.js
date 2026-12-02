/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#050B18',
          900: '#0A1730',
          850: '#0D1D3D',
          800: '#122448',
          700: '#1A2F5C',
          600: '#243C70',
          500: '#324D8C',
        },
        accent: {
          300: '#8FCBFF',
          400: '#6BB6FF',
          500: '#4FA8FF',
          600: '#2E86F0',
          700: '#1D6BD1',
        },
        slate: {
          150: '#EAEEF6',
        },
      },
      fontFamily: {
        display: ['"Sora"', 'sans-serif'],
        sans: ['"Inter"', 'sans-serif'],
      },
      spacing: {
        '4.5': '1.125rem',
      },
      boxShadow: {
        card: '0 1px 2px rgba(5,11,24,0.06), 0 8px 24px -8px rgba(10,23,48,0.18)',
        glow: '0 0 0 1px rgba(79,168,255,0.15), 0 8px 30px -6px rgba(79,168,255,0.25)',
      },
      backgroundImage: {
        'navy-gradient': 'linear-gradient(160deg, #0A1730 0%, #0D1D3D 45%, #122448 100%)',
        'sidebar-gradient': 'linear-gradient(180deg, #0A1730 0%, #050B18 100%)',
        'accent-gradient': 'linear-gradient(135deg, #4FA8FF 0%, #2E86F0 100%)',
      },
    },
  },
  plugins: [],
}
