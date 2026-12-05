/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Deep forest green — the primary brand colour.
        primary: {
          50: '#f3f7f2',
          100: '#e3ece2',
          200: '#c7d9c6',
          300: '#a1bfa0',
          400: '#75a075',
          500: '#518451',
          600: '#3d6b41',
          700: '#325437',
          800: '#2b4630',
          900: '#243a29',
          950: '#122016',
        },
        // Warm sand — used sparingly for contrast against the greens.
        accent: {
          50: '#faf7ef',
          100: '#f3ecd9',
          200: '#e6d7b0',
          300: '#d6bd81',
          400: '#c6a55c',
          500: '#b58f46',
          600: '#9a743b',
          700: '#7c5a33',
          800: '#664b2f',
          900: '#573f2a',
          950: '#302215',
        },
        // Warm paper neutrals (slightly cool-grey green tint).
        neutral: {
          50: '#f8f8f5',
          100: '#f1f1ec',
          200: '#e4e4dc',
          300: '#d1d1c6',
          400: '#a8a89b',
          500: '#7c7c70',
          600: '#5c5c52',
          700: '#454540',
          800: '#2e2e2b',
          900: '#1c1c1a',
          950: '#111110',
        },
        paper: '#f6f7f2',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        display: ['Fraunces', 'Iowan Old Style', 'Georgia', 'ui-serif', 'serif'],
        mono: ['Fira Code', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      backgroundImage: {
        brand: 'linear-gradient(140deg, #3d6b41 0%, #2b4630 55%, #1b2d20 100%)',
        'brand-soft': 'linear-gradient(135deg, rgba(61,107,65,0.12), rgba(43,70,48,0.04))',
        forest: "url('/forest.jpg')",
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(28 28 26 / 0.04), 0 8px 24px -16px rgb(28 28 26 / 0.18)',
        cardHover: '0 2px 4px 0 rgb(28 28 26 / 0.05), 0 18px 40px -20px rgb(28 28 26 / 0.22)',
        panel: '0 0 0 1px rgb(28 28 26 / 0.04), 0 2px 8px -2px rgb(28 28 26 / 0.08)',
        glow: '0 0 0 1px rgb(61 107 65 / 0.18), 0 14px 30px -14px rgb(43 70 48 / 0.5)',
        inset: 'inset 0 1px 0 0 rgb(255 255 255 / 0.14)',
        lift: '0 12px 32px -18px rgb(28 28 26 / 0.35)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out both',
        'slide-up': 'slideUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) both',
        'scale-in': 'scaleIn 0.3s ease-out both',
        'fade-in-down': 'fadeInDown 0.5s cubic-bezier(0.16, 1, 0.3, 1) both',
        'bounce-in': 'bounceIn 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
        float: 'float 8s ease-in-out infinite',
        drift: 'drift 22s ease-in-out infinite alternate',
        shimmer: 'shimmer 1.8s linear infinite',
        'grow-x': 'growX 0.7s cubic-bezier(0.16, 1, 0.3, 1) both',
        'ring-pulse': 'ringPulse 2.4s ease-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInDown: {
          '0%': { opacity: '0', transform: 'translateY(-12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        bounceIn: {
          '0%': { opacity: '0', transform: 'scale(0.82)' },
          '60%': { opacity: '1', transform: 'scale(1.03)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseSoft: {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.05)', opacity: '0.9' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        drift: {
          '0%': { transform: 'scale(1.06) translate3d(0, 0, 0)' },
          '100%': { transform: 'scale(1.12) translate3d(-1.5%, -1%, 0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        growX: {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        ringPulse: {
          '0%': { boxShadow: '0 0 0 0 rgb(61 107 65 / 0.35)' },
          '70%': { boxShadow: '0 0 0 12px rgb(61 107 65 / 0)' },
          '100%': { boxShadow: '0 0 0 0 rgb(61 107 65 / 0)' },
        },
      },
    },
  },
  plugins: [],
};
