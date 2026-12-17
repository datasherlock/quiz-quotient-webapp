/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    screens: {
      sm: '640px',
      tablet: '720px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        canvas: 'var(--canvas)',
        surface: 'var(--surface)',
        hover: 'var(--hover)',
        line: 'var(--border)',
        fg: 'var(--text)',
        'fg-2': 'var(--text-2)',
        'fg-3': 'var(--text-3)',
        ink: 'var(--ink)',
        'on-ink': 'var(--on-ink)',
        focus: 'var(--focus)',
        danger: 'var(--danger)',
        warning: 'var(--warning)',
        ok: 'var(--ok)',
        scrim: 'var(--scrim)',
      },
      borderRadius: {
        control: '6px',
        surface: '10px',
        sheet: '16px',
      },
      fontSize: {
        '12': ['12px', { lineHeight: '16px' }],
        '13': ['13px', { lineHeight: '18px' }],
        '14': ['14px', { lineHeight: '20px' }],
        '16': ['16px', { lineHeight: '22px' }],
        '20': ['20px', { lineHeight: '26px' }],
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
        serif: ['Fraunces', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        menu: 'var(--shadow-menu)',
        dialog: 'var(--shadow-dialog)',
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
      },
      transitionDuration: {
        '120': '120ms',
        '180': '180ms',
        '260': '260ms',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'fade-out': { from: { opacity: '1' }, to: { opacity: '0' } },
        'menu-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'dialog-in': {
          from: { opacity: '0', transform: 'scale(0.98)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'sheet-in': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'sheet-out': { from: { transform: 'translateY(0)' }, to: { transform: 'translateY(100%)' } },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 120ms cubic-bezier(0.2, 0, 0, 1) both',
        'fade-out': 'fade-out 120ms cubic-bezier(0.2, 0, 0, 1) both',
        'menu-in': 'menu-in 120ms cubic-bezier(0.2, 0, 0, 1) both',
        'dialog-in': 'dialog-in 180ms cubic-bezier(0.2, 0, 0, 1) both',
        'sheet-in': 'sheet-in 260ms cubic-bezier(0.2, 0, 0, 1) both',
        'sheet-out': 'sheet-out 180ms cubic-bezier(0.2, 0, 0, 1) both',
        'toast-in': 'toast-in 180ms cubic-bezier(0.2, 0, 0, 1) both',
      },
    },
  },
  plugins: [
    function inputTypeVariants({ addVariant }) {
      addVariant('coarse', '@media (pointer: coarse)');
      addVariant('fine', '@media (hover: hover) and (pointer: fine)');
    },
  ],
};
