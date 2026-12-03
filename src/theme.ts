import { createTheme } from "@mui/material/styles";

/**
 * The site's design tokens: a dark navy page, cream text and brass accents
 * taken from the menorah's gradients (see Menorah.tsx).
 *
 * `cssVariables` puts the palette on :root as `--mui-palette-*`, so plain CSS
 * files can use the same colours, e.g. `var(--mui-palette-primary-main)`.
 */

export const navy = {
  /** The page */
  deep: "#000011",
  /** Panels and text areas */
  panel: "#222233",
  /** Hovered or raised surfaces on a panel */
  raised: "#2e2e44",
};

export const cream = "#ddddc8";

/** Secondary text, and the switch's off state (cream at 72%) */
export const creamMuted = "rgba(221, 221, 200, 0.72)";

/** Borders of outlined buttons, chips and inputs (cream at 38%) */
export const outline = "rgba(221, 221, 200, 0.38)";

/** From the menorah's brass gradients */
export const brass = {
  light: "#f0e2b6",
  main: "#c8ac6c",
  dark: "#8f7543",
  /** Dark text on brass */
  ink: "#1a1408",
};

export const fonts = {
  /** Buttons, notes, transliteration and other UI */
  ui: '"Source Sans 3", "Segoe UI", system-ui, -apple-system, sans-serif',
  /** Headings and the English translation */
  serif: '"Frank Ruhl Libre", Georgia, "Times New Roman", serif',
  /**
   * The Hebrew liturgy. To go back to Culmus Shofar (public/fonts, declared in
   * global.css), use '"shofar", "david_clm", "Alef", serif'
   */
  hebrew: '"Frank Ruhl Libre", "shofar", "david_clm", serif',
};

/**
 * One type scale for the whole site. Titles and liturgy are larger on wider
 * screens (`titleWide`, `liturgyWide`). Also on :root as `--type-*`, e.g.
 * `var(--type-liturgy-wide)`.
 */
export const typeScale = {
  overline: "0.6875rem", // 11px: small uppercase labels
  caption: "0.8125rem", // 13px: overlines, footnotes
  small: "0.875rem", // 14px: notes under the candle count
  body: "1rem", // 16px
  lead: "1.25rem", // 20px: the candle count lines
  title: "1.75rem", // 28px: section titles
  titleWide: "2.5rem", // 40px
  liturgy: "1.6rem", // 25.6px: the Hebrew text
  liturgyWide: "2.2rem", // 35.2px
};

/** M3-style corner radii: chips, cards (the theme's shape), sheets */
export const radius = { small: 8, large: 24 };

export const theme = createTheme({
  cssVariables: true,
  // A cream outline ring on every focused control (MUI's opt-in focus ring)
  focusVisible: { outlineColor: cream },
  palette: {
    mode: "dark",
    primary: {
      light: brass.light,
      main: brass.main,
      dark: brass.dark,
      contrastText: brass.ink,
    },
    secondary: {
      main: cream,
      contrastText: navy.panel,
    },
    background: {
      default: navy.deep,
      paper: navy.panel,
    },
    text: {
      primary: cream,
      secondary: creamMuted,
      disabled: "rgba(221, 221, 200, 0.45)",
    },
    divider: "rgba(221, 221, 200, 0.16)",
  },
  shape: {
    borderRadius: 12,
  },
  spacing: 8,
  typography: {
    fontFamily: fonts.ui,
    htmlFontSize: 16,
    h1: { fontFamily: fonts.serif, fontWeight: 500, fontSize: typeScale.titleWide, lineHeight: 1.2 },
    h2: { fontFamily: fonts.serif, fontWeight: 500, fontSize: typeScale.title, lineHeight: 1.25 },
    h3: { fontWeight: 600, fontSize: typeScale.lead, lineHeight: 1.4 },
    subtitle1: { fontSize: typeScale.body, lineHeight: 1.5 },
    body1: { fontSize: typeScale.body, lineHeight: 1.5 },
    body2: { fontSize: typeScale.small, lineHeight: 1.5 },
    caption: { fontSize: typeScale.caption, lineHeight: 1.5 },
    overline: {
      fontSize: typeScale.overline,
      fontWeight: 600,
      letterSpacing: "0.08em",
      lineHeight: 1.6,
    },
    button: { textTransform: "none", fontWeight: 600, letterSpacing: "0.01em" },
  },
  components: {
    // Dark surfaces are tonal (navy steps), not MUI's white elevation overlay
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: "none" } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, minHeight: 40, paddingInline: 20 },
        text: { paddingInline: 12 },
        outlined: { borderColor: outline },
      },
    },
    MuiFab: {
      styleOverrides: {
        extended: {
          height: 56,
          borderRadius: 16,
          paddingInline: 16,
          gap: 12,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { height: 40, borderRadius: radius.small, fontSize: typeScale.small },
        outlined: { borderColor: outline },
        label: { paddingInline: 14 },
      },
    },
    // An M3 switch: a 52×32 track; the thumb grows when on
    MuiSwitch: {
      styleOverrides: {
        root: { width: 68, height: 48, padding: 8 },
        switchBase: {
          padding: 12,
          color: creamMuted,
          "&.Mui-checked": { transform: "translateX(20px)", color: brass.ink },
          "&.Mui-checked .MuiSwitch-thumb": { width: 24, height: 24, margin: 0 },
          "&.Mui-checked + .MuiSwitch-track": {
            opacity: 1,
            backgroundColor: brass.main,
            borderColor: brass.main,
          },
        },
        thumb: {
          width: 16,
          height: 16,
          margin: 4,
          boxShadow: "none",
          transition: "width 150ms, height 150ms, margin 150ms",
        },
        track: {
          boxSizing: "border-box",
          borderRadius: 16,
          opacity: 1,
          backgroundColor: "transparent",
          border: `2px solid ${creamMuted}`,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: { notchedOutline: { borderColor: outline } },
    },
    // Raised surfaces: one navy step up from the panels
    MuiDialog: {
      styleOverrides: { paper: { backgroundColor: navy.raised, borderRadius: radius.large } },
    },
    MuiDrawer: {
      styleOverrides: { paper: { backgroundColor: navy.raised } },
    },
    MuiAutocomplete: {
      styleOverrides: { paper: { backgroundColor: navy.raised, textAlign: "left" } },
    },
    // M3 snackbars are inverse: navy on cream
    MuiSnackbarContent: {
      styleOverrides: {
        root: { backgroundColor: cream, color: navy.panel, borderRadius: radius.small },
      },
    },
    MuiLink: {
      defaultProps: { color: "inherit", underline: "always" },
      styleOverrides: {
        root: {
          textUnderlineOffset: 2,
          textDecorationColor: outline,
          "&:hover": { textDecorationColor: "currentColor" },
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        // Dark ink on brass: readable on cream, dimmed and secondary text alike
        "::selection": {
          backgroundColor: brass.main,
          color: brass.ink,
          textShadow: "none",
        },
        ":root": {
          "--font-ui": fonts.ui,
          "--font-serif": fonts.serif,
          "--font-hebrew": fonts.hebrew,
          ...Object.fromEntries(
            Object.entries(typeScale).map(([name, size]) => [
              `--type-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
              size,
            ])
          ),
        },
      },
    },
  },
});
