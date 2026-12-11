/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        app: {
          bg: 'var(--bg)',
          surface: 'var(--surface)',
          surface2: 'var(--surface2)',
          ink: 'var(--ink)',
          muted: 'var(--muted)',
          line: 'var(--line)',
          teal: 'var(--teal)',
          tealStrong: 'var(--teal-strong)',
          tealSoft: 'var(--teal-soft)',
          saffron: 'var(--saffron)',
          saffronSoft: 'var(--saffron-soft)',
          red: 'var(--red)',
          redSoft: 'var(--red-soft)',
          green: 'var(--green)',
          greenSoft: 'var(--green-soft)',
        },
      },
      boxShadow: {
        card: 'var(--shadow)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
