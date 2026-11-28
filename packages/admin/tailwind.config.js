export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: {
          50: '#f0faf8', 100: '#d0f0ea', 200: '#a1e1d5',
          300: '#6bcbbe', 400: '#3aafa0', 500: '#0B7B6B',
          600: '#096859', 700: '#075548', 800: '#054037', 900: '#032b25',
        },
      },
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
        ibm:   ['IBM Plex Arabic', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
