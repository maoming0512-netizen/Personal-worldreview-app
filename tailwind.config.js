/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F5',
        ink: '#2D2926',
        accent: '#E85A4F',
        'accent-hover': '#D14940',
        success: '#4CAF50',
        warning: '#FF9800',
        danger: '#F44336',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        body: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}