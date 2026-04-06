export default {
  darkMode: 'class',
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', '-apple-system', 'sans-serif'] },
      colors: {
        brand: { 50: '#EEF4FF', 500: '#635BFF', 600: '#5248E8' },
      },
    },
  },
  plugins: [],
}
