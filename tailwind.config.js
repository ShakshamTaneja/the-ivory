/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0A0A0A',
        gold: { DEFAULT: '#C9A227', light: '#D4AF37', dark: '#A07C1E', muted: '#C9A22750' },
        ivory: { DEFAULT: '#F4F0E6', dark: '#E8E0CE', muted: '#F4F0E680' },
        navy: { DEFAULT: '#0F1B2D', light: '#1A2D45', dark: '#080F1A' },
        charcoal: { DEFAULT: '#1E1E1E', light: '#2A2A2A', dark: '#141414' },
        emerald: { DEFAULT: '#0B5D4D', light: '#0D7A62', dark: '#073D33' },
        burgundy: { DEFAULT: '#4A0F1A', light: '#6B1626', dark: '#2E0910' },
        bronze: { DEFAULT: '#6E5A3C', light: '#8A7250', dark: '#4E3F2A' },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-right': 'slideRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideRight: { from: { opacity: 0, transform: 'translateX(-16px)' }, to: { opacity: 1, transform: 'translateX(0)' } },
        glowPulse: { '0%,100%': { boxShadow: '0 0 8px #C9A22740' }, '50%': { boxShadow: '0 0 20px #C9A22780' } },
        shimmer: { from: { backgroundPosition: '-200% center' }, to: { backgroundPosition: '200% center' } },
      },
      backgroundImage: {
        'gold-shimmer': 'linear-gradient(90deg, #C9A227 0%, #F4D03F 40%, #C9A227 60%, #A07C1E 100%)',
        'obsidian-gradient': 'linear-gradient(135deg, #0A0A0A 0%, #0F1B2D 100%)',
        'card-gradient': 'linear-gradient(135deg, #1E1E1E 0%, #141414 100%)',
      },
    },
  },
  plugins: [],
};
