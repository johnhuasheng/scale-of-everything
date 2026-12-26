/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'PingFang SC', 'Microsoft YaHei', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      colors: {
        museum: {
          bg: '#04070d',
          panel: 'rgba(8, 13, 24, 0.78)',
          border: 'rgba(148, 163, 184, 0.16)',
          accent: '#38bdf8',
          gold: '#fbbf24',
        },
      },
    },
  },
  plugins: [],
};
