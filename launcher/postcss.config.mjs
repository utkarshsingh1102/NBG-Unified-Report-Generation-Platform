// Pin an empty PostCSS config so Next/Turbopack doesn't walk up the directory
// tree and pick up an unrelated parent postcss.config (which expects tailwind).
// The launcher uses plain CSS — no PostCSS plugins needed.
const config = { plugins: {} };
export default config;
