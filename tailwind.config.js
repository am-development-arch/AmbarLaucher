/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        ambar: {
          50: '#fffbe6',
          100: '#fff4b3',
          200: '#ffe980',
          300: '#ffdd4d',
          400: '#ffd21a',
          500: '#FFBF00', // Principal accent
          600: '#e6ac00',
          700: '#b38600',
          800: '#806000',
          900: '#4d3a00',
        },
        dark: {
          bg: '#0F0F0F',
          surface: '#1A1A1A',
          card: '#242424',
          border: '#333333',
          muted: '#2A2A2A',
        },
        light: {
          bg: '#F5F5F5',
          surface: '#FFFFFF',
          card: '#FAFAFA',
          border: '#E5E5E5',
          muted: '#EAEAEA',
        },
        game: {
          success: '#22C55E',
          danger: '#EF4444',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      }
    },
  },
  plugins: [],
}
