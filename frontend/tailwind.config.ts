import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#172033",
        mist: "#eef4f7",
        cloud: "#f7fafc",
        azure: "#2764c9",
        teal: "#0f766e",
        amber: "#b45309"
      },
    },
  },
  plugins: [],
};

export default config;
