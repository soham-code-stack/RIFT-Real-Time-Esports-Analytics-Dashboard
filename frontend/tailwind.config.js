/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        void: "#08090D", // page background — deep, cool near-black
        surface: "#111319", // card background (before glass overlay)
        surface2: "#161923",
        line: "rgba(255,255,255,0.08)",
        // Token names kept as "cyan"/"violet" for compatibility with existing
        // classes, but remapped to a premium indigo + warm gold palette
        // instead of the neon cyan/purple gamer-site look.
        cyan: {
          DEFAULT: "#7B7FFF", // soft electric indigo — primary accent
          soft: "rgba(123,127,255,0.14)",
        },
        violet: {
          DEFAULT: "#E8B23D", // warm gold — secondary accent, used sparingly
          soft: "rgba(232,178,61,0.14)",
        },
        win: "#3DD68C",
        loss: "#F2555A",
        draw: "#F2B807",
        ink: {
          DEFAULT: "#EDEEF3",
          muted: "#8D8FA3",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 32px rgba(123,127,255,0.22)",
        premium: "0 20px 60px -20px rgba(0,0,0,0.6)",
        "inner-glass": "inset 0 1px 0 0 rgba(255,255,255,0.06)",
      },
      backgroundImage: {
        "grid-fade":
          "radial-gradient(circle at 15% -5%, rgba(123,127,255,0.14), transparent 45%), radial-gradient(circle at 90% 10%, rgba(232,178,61,0.08), transparent 40%)",
        "orb-primary": "radial-gradient(circle, rgba(123,127,255,0.35), transparent 70%)",
        "orb-secondary": "radial-gradient(circle, rgba(232,178,61,0.28), transparent 70%)",
      },
    },
  },
  plugins: [],
};
