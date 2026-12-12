/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        teal:  {
          50:  '#f0faf8', 100: '#d0f0ea', 200: '#a1e1d5',
          300: '#6bcbbe', 400: '#3aafa0', 500: '#0B7B6B',
          600: '#096859', 700: '#075548', 800: '#054037',
          900: '#032b25',
        },
        sand:  { 50: '#fdfcf9', 100: '#f7f5ef', 200: '#ede9df' },
      },
      fontFamily: {
        cairo:   ['Cairo', 'sans-serif'],
        ibm:     ['IBM Plex Sans Arabic', 'sans-serif'],
      },
      borderRadius: { '2xl': '1rem', '3xl': '1.5rem' },
    },
  },
  plugins: [],
}
