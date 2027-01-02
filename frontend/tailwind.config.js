/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Sora"', 'system-ui', 'sans-serif'],
        sora: ['Sora', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: '#0A0A0B',
        graphite: '#18181B',
        ivory: '#F5F2EB',
        signal: '#FF5C16',
        silver: '#B8BCC5',
      },
      boxShadow: {
        studio: '0 30px 80px -20px rgba(0, 0, 0, 0.85)',
        'studio-light': '0 24px 60px -18px rgba(10, 10, 11, 0.14)',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};
