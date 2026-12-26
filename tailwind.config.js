/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'serif'],
        display: ['"Newsreader"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        paper: {
          DEFAULT: '#FAF9F6',
          subtle: '#F3F1EC',
          surface: '#FFFFFF',
          border: '#E7E5E0',
        },
        sage: {
          DEFAULT: '#2F5D50',
          hover: '#244A3F',
          soft: '#EEF4F1',
          muted: '#5A7D72',
        },
      },
    },
  },
  plugins: [],
};
