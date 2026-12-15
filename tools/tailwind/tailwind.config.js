// Tailwind build for welzee.com (replaces the cdn.tailwindcss.com script).
// Rebuild after adding or changing classes in any page, script or blog article:
//   cd tools/tailwind && npm run build
// Blog articles live in the database: save the live article HTML into content/ first
// (see README.txt) so their classes are included.
module.exports = {
  content: [
    '../../*.php',
    '../../includes/**/*.php',
    '../../api/**/*.php',
    '../../assets/js/*.js',
    '../../assets/js/3d/*.js',
    '../../assets/js/toolkit/*.js',
    './content/**/*.html',
  ],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      colors: {
        primary: 'var(--color-primary, #22c55e)',
        'primary-dark': 'var(--color-primary-dark, #16a34a)',
        'primary-light': 'var(--color-primary-light, #dcfce7)',
        secondary: 'var(--color-secondary, #0f172a)',
        'secondary-light': 'var(--color-secondary-light, #1e293b)',
        'secondary-dark': 'var(--color-secondary-dark, #090d16)',
        brand: {
          50: 'var(--color-primary-light, #dcfce7)',
          100: 'var(--color-primary-light, #dcfce7)',
          500: 'var(--color-primary, #22c55e)',
          600: 'var(--color-primary-dark, #16a34a)',
          700: 'var(--color-primary-dark, #16a34a)'
        }
      }
    }
  }
};
