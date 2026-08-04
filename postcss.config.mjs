/** Tailwind v4 ships as a PostCSS plugin — no separate tailwind.config.js
 *  is required for token definition; tokens live in globals.css via @theme. */
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
