import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C'
        },
        ink: {
          900: '#1E293B',
          800: '#334155',
          700: '#475569',
          600: '#475569',
          500: '#64748B',
          400: '#94A3B8'
        },
        mia: {
          bg: '#F4F6F9',
          surface: '#FFFFFF',
          subtle: '#F8FAFC',
          rail: '#F1F5F9',
          border: '#EAEEF4',
          input: '#DDE3EC'
        }
      },
      fontFamily: {
        sans: ['var(--font-outfit)', 'Outfit', 'ui-sans-serif', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};

export default config;
