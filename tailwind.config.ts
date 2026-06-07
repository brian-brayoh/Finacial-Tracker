import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  "#E1F5EE",
          100: "#9FE1CB",
          500: "#1D9E75",
          600: "#0F6E56",
          700: "#085041",
        },
        danger: {
          50:  "#FAECE7",
          500: "#D85A30",
          600: "#993C1D",
        },
        info: {
          50:  "#E6F1FB",
          500: "#185FA5",
        }
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
