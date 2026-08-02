/** @type {import('tailwindcss').Config} */

// Semantic tokens are backed by CSS variables (RGB channel triplets) defined in globals.css for the
// light (:root) and dark (.dark) themes. Using the `rgb(var(--x) / <alpha-value>)` form keeps Tailwind
// opacity utilities (e.g. bg-surface/70) working across both themes. New UI should reach for these
// semantic names (bg-surface, text-content, border-line, text-primary …) so it is dark-aware for free.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Semantic design tokens (theme-aware) ───────────────────────────────
        app: token('app'),                 // page background
        surface: token('surface'),         // cards / panels
        subtle: token('subtle'),           // muted fills: inputs, table headers, hover
        line: token('line'),               // default borders
        'line-strong': token('line-strong'),
        content: token('content'),         // strong / primary text
        muted: token('muted'),             // secondary text
        faint: token('faint'),             // tertiary text / disabled
        primary: {
          DEFAULT: token('primary'),
          strong: token('primary-strong'),
          fg: token('primary-fg'),
          soft: token('primary-soft'),     // tinted badge/hover background
        },
        success: { DEFAULT: token('success'), soft: token('success-soft') },
        warning: { DEFAULT: token('warning'), soft: token('warning-soft') },
        critical: { DEFAULT: token('critical'), soft: token('critical-soft') },
        earth: {
          50: '#fdf8f0',
          100: '#f9edd8',
          200: '#f2d8a8',
          300: '#e8bc6e',
          400: '#dc9c3a',
          500: '#c47d1e',
          600: '#a36018',
          700: '#824618',
          800: '#6b391a',
          900: '#5a3019',
        },
        forest: {
          50: '#f0f7f0',
          100: '#dceedd',
          200: '#baddbc',
          300: '#8ec490',
          400: '#60a763',
          500: '#3e8c42',
          600: '#2e7031',
          700: '#265929',
          800: '#214824',
          900: '#1c3c1f',
        },
        harvest: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
        alert: {
          critical: '#dc2626',
          high: '#ea580c',
          medium: '#ca8a04',
          low: '#16a34a',
        }
      },
      fontFamily: {
        // Modern-SaaS direction: clean system sans throughout (headings included). A native UI stack
        // avoids a webfont round-trip while staying crisp on every OS.
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        display: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        body: ['ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.25s ease-out both',
      },
      backgroundImage: {
        'field-pattern': "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23386641' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
      }
    },
  },
  plugins: [],
}
