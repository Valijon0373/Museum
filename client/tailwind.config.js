/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '1.5rem',
        lg: '2rem',
      },
      screens: {
        '2xl': '1320px',
      },
    },
    extend: {
      colors: {
        emeraldHeritage: {
          50: '#eef5f3',
          100: '#d5e6e0',
          200: '#adcdc3',
          300: '#7cad9f',
          400: '#4e8b7b',
          500: '#2d6a5b',
          600: '#1b4d3e',
          700: '#14453d',
          800: '#10352f',
          900: '#0b2622',
        },
        goldAccent: {
          50: '#fbf7eb',
          100: '#f5eac9',
          200: '#ebd698',
          300: '#dfbc62',
          400: '#d4af37',
          500: '#c69c4a',
          600: '#a67c2e',
          700: '#855f23',
          800: '#6b4c20',
          900: '#583f1d',
        },
        sand: {
          50: '#faf7f2',
          100: '#f2eae0',
          200: '#e8dccb',
          300: '#d9c5ab',
          400: '#c6a984',
          500: '#b39066',
        },
        ink: {
          DEFAULT: '#1e1b18',
          muted: '#575049',
          subtle: '#7a7167',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        heritage: '0 10px 30px -12px rgba(20, 69, 61, 0.14)',
        card: '0 4px 20px -4px rgba(30, 27, 24, 0.08)',
      },
    },
  },
  plugins: [],
};
