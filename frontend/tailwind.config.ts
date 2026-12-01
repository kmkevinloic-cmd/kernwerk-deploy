import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        copper: {
          DEFAULT: '#C4711A',
          50: '#fdf5ec',
          100: '#fbe5cc',
          200: '#f5c88a',
          300: '#efa84d',
          400: '#e8882a',
          500: '#C4711A',
          600: '#a05615',
          700: '#7d4210',
          800: '#5a2f0a',
          900: '#381d05',
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
