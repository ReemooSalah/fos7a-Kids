/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      maxWidth: { app: 'var(--app-w)' },
      colors: {
        primary: '#5C35BF',
        'primary-dark': '#2D1B69',
        'primary-darker': '#1E0A4A',
        gold: '#F5A623',
        // لغة التصميم الجديدة (فسحي)
        cream: '#FFF4D9',
        ink: '#3A2D63',
        muted: '#6B6290',
        sun: '#FFB703',
        tangerine: '#FF9F1C',
        coral: '#FF7A6B',
        lilac: '#E4DAFB',
        blush: '#FFD6E0',
        mint: '#CFEFBF',
        sky: '#BFE6F7',
        peach: '#FFE2BD',
        butter: '#FFE9B0',
        mist: '#F1ECFA',
        sand: '#F7EFD9',
      },
      fontFamily: {
        arabic: ['Tajawal', 'Cairo', 'sans-serif'],
        display: ['"Baloo Bhaijaan 2"', 'Tajawal', 'sans-serif'],
        body: ['Tajawal', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 20px rgba(58,45,99,0.10)',
        soft: '0 6px 16px rgba(58,45,99,0.12)',
        lift: '0 12px 28px rgba(58,45,99,0.12)',
        sun: '0 10px 24px rgba(255,159,28,0.35)',
      },
    },
  },
  plugins: [],
}
