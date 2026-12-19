/**
 * Markket palette v2 — graphite, off-white, cobalt, baby blue.
 * Serious typographic base with a single confident accent.
 * Legacy keys (rosa/cyan/magenta) are kept as aliases so existing
 * imports keep compiling; they now resolve into the new palette.
 */

const cobalt = {
  light: '#E8EEFB',
  main: '#2547D0',
  dark: '#1B349B',
  gradient: 'linear-gradient(135deg, #2547D0 0%, #1B349B 100%)',
};

const babyBlue = {
  light: '#EAF4FB',
  main: '#8FC1E8',
  dark: '#5E97C4',
  gradient: 'linear-gradient(135deg, #8FC1E8 0%, #5E97C4 100%)',
};

const graphite = {
  light: '#ECEDF0',
  main: '#33373E',
  dark: '#1E2126',
  gradient: 'linear-gradient(135deg, #33373E 0%, #1E2126 100%)',
};

export const markketColors = {
  // Primary accent
  cobalt,
  // Secondary accent
  babyBlue,
  // Ink / dark surfaces
  graphite,

  // Legacy aliases — resolve into the new palette
  rosa: cobalt,
  cyan: babyBlue,
  magenta: graphite,

  neutral: {
    white: '#FFFFFF',
    offWhite: '#FAF9F7',
    lightGray: '#F2F1EE',
    gray: '#E4E3DF',
    mediumGray: '#8A8F98',
    darkGray: '#5C616A',
    charcoal: '#33373E',
    black: '#1B1D21',
  },
  warm: {
    sand: '#F1ECE3',
    terracotta: '#C97B5A',
    coral: '#E08A72',
  },
  status: {
    success: '#3E9B63',
    warning: '#D98E2B',
    error: '#C94F44',
    info: '#2547D0',
  },
  gradients: {
    hero: 'linear-gradient(135deg, #2547D0 0%, #1B349B 100%)',
    fresh: 'linear-gradient(135deg, #8FC1E8 0%, #2547D0 100%)',
    sunset: 'linear-gradient(135deg, #2547D0 0%, #8FC1E8 100%)',
    elegant: 'linear-gradient(135deg, #F2F1EE 0%, #FAF9F7 100%)',
    overlay: 'linear-gradient(180deg, rgba(27, 29, 33, 0.2) 0%, rgba(27, 29, 33, 0.55) 100%)',
  },
  sections: {
    shop: {
      main: '#2547D0',
      light: '#E8EEFB',
    },
    blog: {
      main: '#33373E',
      light: '#ECEDF0',
    },
    events: {
      main: '#3D74A6',
      light: '#EAF4FB',
    },
    newsletter: {
      main: '#2547D0',
      light: '#E8EEFB',
    },
    about: {
      main: '#3D74A6',
      light: '#EAF4FB',
    },
  },
};

export const markketTailwindColors = {
  markket: {
    // Legacy aliases kept for existing @apply usage in app/styles/*.scss
    yellow: '#FBDA0F',
    blue: '#2547D0',
    pink: '#2547D0',
    cyanLegacy: '#8FC1E8',

    // Design-system semantic tokens
    cobalt: cobalt.main,
    cobaltLight: cobalt.light,
    cobaltDark: cobalt.dark,
    babyBlue: babyBlue.main,
    babyBlueLight: babyBlue.light,
    graphite: graphite.main,
    graphiteLight: graphite.light,
    graphiteDark: graphite.dark,

    // Legacy token aliases
    rosa: cobalt.main,
    rosaLight: cobalt.light,
    cyan: babyBlue.main,
    cyanLight: babyBlue.light,
    magenta: graphite.main,
    magentaLight: graphite.light,

    sand: '#F1ECE3',
    terracotta: '#C97B5A',
    coral: '#E08A72',
    charcoal: '#33373E',
    offWhite: '#FAF9F7',
    gray: '#E4E3DF',
    success: '#3E9B63',
    warning: '#D98E2B',
    error: '#C94F44',
    info: '#2547D0',
  },
};

export const markketMantineColors = {
  cobalt: ['#eef2fd', '#dde5fa', '#b9c9f2', '#93abe9', '#7391e2', '#5f80dd', '#2547d0', '#1b349b', '#162b80', '#102165'],
  babyBlue: ['#f0f7fc', '#e2eff8', '#c4ddef', '#a3c9e6', '#8fc1e8', '#5e97c4', '#3d74a6', '#33628e', '#2a5177', '#214060'],
  graphite: ['#f4f5f6', '#e8e9eb', '#cfd1d5', '#b3b6bc', '#9ba0a7', '#8c9199', '#33373e', '#2a2d33', '#1e2126', '#14161a'],

  // Legacy aliases — same tuples, old names keep working
  rosa: ['#eef2fd', '#dde5fa', '#b9c9f2', '#93abe9', '#7391e2', '#5f80dd', '#2547d0', '#1b349b', '#162b80', '#102165'],
  cyan: ['#f0f7fc', '#e2eff8', '#c4ddef', '#a3c9e6', '#8fc1e8', '#5e97c4', '#3d74a6', '#33628e', '#2a5177', '#214060'],
  magenta: ['#f4f5f6', '#e8e9eb', '#cfd1d5', '#b3b6bc', '#9ba0a7', '#8c9199', '#33373e', '#2a2d33', '#1e2126', '#14161a'],
  sand: ['#fbf8f3', '#f6f1e8', '#f1ece3', '#e5dccc', '#d8cab2', '#cbb897', '#bfa87f', '#a68f66', '#8a7551', '#6e5c3d'],
  charcoal: ['#f4f5f6', '#e8e9eb', '#cfd1d5', '#b3b6bc', '#9ba0a7', '#8c9199', '#33373e', '#2a2d33', '#1e2126', '#14161a'],
};
