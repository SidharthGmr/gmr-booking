/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Taxi yellow — primary action colour
        brand: {
          50: '#FFF9E6',
          100: '#FFF0BF',
          200: '#FFE08A',
          300: '#FFD055',
          400: '#FFC21F',
          500: '#F5AD00',
          600: '#D18E00',
          700: '#A66F00',
          800: '#7A5200',
          900: '#4D3300',
        },
        // Night-road navy — text, sidebar, surfaces
        ink: {
          50: '#F6F7F9',
          100: '#ECEEF2',
          200: '#D5D9E2',
          300: '#B0B8C9',
          400: '#8591AA',
          500: '#64708C',
          600: '#4E5973',
          700: '#3F485E',
          800: '#1E2536',
          900: '#0F172A',
          950: '#0A0F1C',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px -4px rgba(15, 23, 42, 0.08)',
        lift: '0 12px 32px -8px rgba(15, 23, 42, 0.18)',
      },
      keyframes: {
        'fade-in': { from: { opacity: 0, transform: 'translateY(4px)' }, to: { opacity: 1, transform: 'none' } },
        ping2: { '75%, 100%': { transform: 'scale(2.2)', opacity: 0 } },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        ping2: 'ping2 1.6s cubic-bezier(0, 0, 0.2, 1) infinite',
      },
    },
  },
  plugins: [],
};
