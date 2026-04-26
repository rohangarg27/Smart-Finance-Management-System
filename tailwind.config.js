/** @type {import('tailwindcss').Config} */
export default {
  content: ['./client/index.html', './client/src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0a0a',
        card: '#111111',
        border: '#1f1f1f',
        muted: '#9ca3af',
      },
      backgroundImage: {
        'gradient-purple': 'linear-gradient(135deg, #4f46e5 0%, #a855f7 100%)',
      },
    },
  },
  plugins: [],
};
