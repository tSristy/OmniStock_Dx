// THE one place to change the look of the app.
// Plain CommonJS so BOTH tailwind.config.js (class names like bg-brand-600) and theme.js
// (icon / gradient colors that classes can't reach) read the same values.
//
// The whole app uses exactly three kinds of colour:
//   1. brand   - the one accent: buttons, active states, links, gradients
//   2. neutral - Tailwind `slate` (white -> slate-900 is also the app's "black")
//   3. status  - success (blue), warning (amber), danger (rose)
//
// Re-brand = edit `brand`. Nothing else.
module.exports = {
  brand: { 50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca', 900: '#312e81' },
  status: { success: '#2563eb', warning: '#f59e0b', danger: '#e11d48' },
};
