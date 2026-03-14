/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#1A56DB",
        secondary: "#057A55",
        accent: "#F59E0B",
        surface: "#F9FAFB",
      },
      fontFamily: {
        display: ["'Sora'", "serif"],
        body: ["'DM Sans'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
