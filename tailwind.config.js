/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'electric-blue': '#0ea5e9',
        'tech-dark': '#0b0f19',
        'panel-dark': '#131b2f',
        'panel-border': '#1e293b'
      }
    },
  },
  plugins: [],
}
