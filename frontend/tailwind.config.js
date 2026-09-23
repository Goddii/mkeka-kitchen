/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Outfit", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["Cormorant Garamond", "Georgia", "serif"],
      },
      colors: {
        /* Mkeka Kitchen — restrained warm palette.
           Food photography provides the colour; the interface stays quiet. */
        ivory: "#FAF7F2",
        cream: "#F0EBE1",
        warm: "#E8E2D6",
        ink: "#1C1917",
        stone: "#57534E",
        mist: "#A8A29E",
        gold: "#B8960E",
        danger: "#9F1239",
        whatsapp: "#25D366",
        safaricom: "#43B02A",
      },
      borderRadius: {
        card: "16px",
        field: "12px",
        pill: "9999px",
      },
      boxShadow: {
        card: "0 1px 3px rgba(28,25,23,0.04), 0 8px 24px rgba(28,25,23,0.06)",
        "card-hover": "0 2px 8px rgba(28,25,23,0.06), 0 12px 32px rgba(28,25,23,0.08)",
        field: "0 1px 2px rgba(28,25,23,0.05)",
        float: "0 4px 16px rgba(28,25,23,0.10)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.6s ease-out",
      },
    },
  },
  plugins: [],
};
