/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        yt: {
          bg: '#0f0f0f',
          surface: '#181818',
          elevated: '#212121',
          hover: '#2c2c2c',
          border: '#303030',
          muted: '#aaaaaa',
          red: '#ff0033',
          green: '#2ba640',
          blue: '#3ea6ff',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
