import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#0d5c46",
          dark: "#083d2f",
          light: "#1a8f6e",
        },
        accent: "#f4a300",
      },
    },
  },
  plugins: [],
};

export default config;
