/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1e3a5f',
          50: '#e8edf4',
          100: '#c5d1e3',
          200: '#9fb3d0',
          300: '#7995bd',
          400: '#5c7eaf',
          500: '#3f67a1',
          600: '#355993',
          700: '#294983',
          800: '#1e3a5f',
          900: '#122540',
        },
        accent: {
          DEFAULT: '#e8a838',
          50: '#fdf6e9',
          100: '#faebc7',
          200: '#f7dfa3',
          300: '#f4d37f',
          400: '#f1c85b',
          500: '#e8a838',
          600: '#d49520',
          700: '#b07a18',
          800: '#8c6012',
          900: '#68470c',
        },
      },
      fontFamily: {
        serif: ['Noto Serif SC', 'serif'],
        sans: ['Noto Sans SC', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
