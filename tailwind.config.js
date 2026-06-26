/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      animation: {
        'glow': 'glow 1.5s ease-in-out infinite alternate',
        'glitch': 'glitch 0.2s ease-in-out infinite',
        'flash': 'flash 0.5s ease-in-out infinite',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px #fbbf24, 0 0 10px #fbbf24' },
          '100%': { boxShadow: '0 0 20px #fbbf24, 0 0 40px #fbbf24, 0 0 60px #f59e0b' },
        },
        glitch: {
          '0%': { transform: 'translate(0)' },
          '20%': { transform: 'translate(-5px, 3px)' },
          '40%': { transform: 'translate(5px, -3px)' },
          '60%': { transform: 'translate(-3px, -5px)' },
          '80%': { transform: 'translate(3px, 5px)' },
          '100%': { transform: 'translate(0)' },
        },
        flash: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.3' },
        },
      },
    },
  },
  plugins: [],
};