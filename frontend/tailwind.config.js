/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["'Cormorant Garamond'", "serif"],
        body: ["'Work Sans'", "sans-serif"],
      },
      colors: {
        cocoa: {
          50: "#fbf7f2",
          100: "#f3e9dd",
          900: "#3a2318",
        },
      },
      letterSpacing: {
        widest2: "0.35em",
      },
    },
  },
  plugins: [],
};
