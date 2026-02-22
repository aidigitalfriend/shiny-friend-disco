/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './contexts/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        neural: {
          50: '#f0f4ff',
          100: '#e0e9fe',
          200: '#c1d3fc',
          300: '#93b4fa',
          400: '#5e8df6',
          500: '#3a6cf0',
          600: '#244de5',
          700: '#1c3bd2',
          800: '#1d32ab',
          900: '#1d2e87',
        },
        brand: {
          50: '#f0fafa',
          100: '#d0f0f0',
          200: '#a1e0e2',
          300: '#6cc9cd',
          400: '#40adb4',
          500: '#2a929a',
          600: '#23757c',
          700: '#215f65',
          800: '#214e53',
          900: '#204247',
        },
      },
    },
  },
  plugins: [],
};
