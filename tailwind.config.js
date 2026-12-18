/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        olive: {
          50: '#f5f6f1',
          100: '#e7eae0',
          200: '#cfd5c1',
          300: '#adb797',
          400: '#85936a',
          500: '#65734b',
          600: '#4e5a39',
          700: '#3d472d',
          800: '#2d3522',
          900: '#232a1a',
          950: '#161b10',
        },
        gold: {
          50: '#fbf8f1',
          100: '#f5ebd8',
          200: '#ead5b0',
          300: '#dcc08b',
          400: '#c8ae7d',
          500: '#b29156',
          600: '#967641',
          700: '#785c32',
          800: '#5e4828',
          900: '#46361f',
        },
        crimson: {
          50: '#fdf3f2',
          100: '#fae3e0',
          200: '#f5c6c1',
          300: '#eca199',
          500: '#a43529',
          600: '#8c2a1f',
          700: '#7a241b',
          800: '#621c15',
          900: '#4c1510',
        },
        cream: {
          50: '#fcfaf6',
          100: '#f3eee4',
          200: '#e6dfd1',
          300: '#d5cbb8',
        },
      },
    },
  },
  plugins: [],
};
