import { createTheme } from "@mui/material/styles";

/**
 * The site's design tokens: a printed siddur page held up to a brass menorah.
 * Midnight page, wax-cream text, brass for the one thing to notice, and
 * candlelight for tonight's sentence and the menorah's glow. No shadows or
 * cards: surfaces are tonal (one step, Dusk) and lines are brass hairlines.
 *
 * `cssVariables` puts the palette on :root as `--mui-palette-*`, so plain CSS
 * files can use the same colours, e.g. `var(--mui-palette-primary-main)`.
 */

export const navy = {
  /** Midnight: the page */
  deep: "#000011",
  /** Dusk: the one raised surface (text options, city list, toasts) */
  panel: "#14152e",
  /** Hovered rows on Dusk */
  raised: "#1e2040",
};

/** Wax: the Hebrew and main text */
export const cream = "#ddddc8";

/** Ash: English, notes and other secondary text (solid, so it never stacks) */
export const creamMuted = "#9d9c8e";

/** From the menorah's brass gradients */
export const brass = {
  /** Candlelight: tonight's sentence and the glow */
  light: "#f0e2b6",
  main: "#c8ac6c",
  dark: "#8f7543",
  /** Dark text on brass */
  ink: "#1a1408",
};

/** Brass hairlines: field outlines, the panel's edge, link underlines */
export const outline = "rgba(200, 172, 108, 0.32)";
export const hairline = "rgba(200, 172, 108, 0.2)";

const garamond = '"EB Garamond Variable", "EB Garamond", Garamond, "Iowan Old Style", Georgia, serif';

export const fonts = {
  /** All the Latin text: the page is set in one book face */
  ui: garamond,
  serif: garamond,
  /**
   * The Hebrew liturgy. To go back to Culmus Shofar (public/fonts, declared in
   * global.css), use '"shofar", "david_clm", "Alef", serif'
   */
  hebrew: '"Frank Ruhl Libre", "shofar", "david_clm", serif',
};

/**
 * One type scale for the whole site (phone, then ≥600px as `*Wide`). EB
 * Garamond has a small x-height, so it's set a size larger than a sans would
 * be. Also on :root as `--type-*`, e.g. `var(--type-liturgy-wide)`.
 */
export const typeScale = {
  caption: "0.9375rem", // 15px: notes, footer
  small: "1rem", // 16px: the panel's samples
  body: "1.0625rem", // 17px: UI text
  gloss: "1.125rem", // 18px: transliteration and English under the Hebrew
  glossWide: "1.25rem", // 20px
  lead: "1.3125rem", // 21px: the line under tonight's count
  leadWide: "1.5625rem", // 25px
  title: "1.875rem", // 30px: section titles
  titleWide: "2.375rem", // 38px
  hero: "2.5rem", // 40px: tonight's count
  heroWide: "3.5rem", // 56px
  liturgy: "1.6rem", // 25.6px: the Hebrew text
  liturgyWide: "2.2rem", // 35.2px
};

/** Corner radii by hierarchy: fields, lists, the panel */
export const radius = { small: 6, medium: 12, large: 20 };

export const theme = createTheme({
  cssVariables: true,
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
      contrastText: navy.deep,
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
    divider: hairline,
    action: {
      hover: "rgba(200, 172, 108, 0.08)",
      selected: "rgba(200, 172, 108, 0.14)",
      focus: "rgba(200, 172, 108, 0.14)",
    },
  },
  shape: {
    borderRadius: radius.medium,
  },
  spacing: 8,
  typography: {
    fontFamily: fonts.ui,
    htmlFontSize: 16,
    fontSize: 15, // MUI's 14px base, scaled up for Garamond
    h1: { fontWeight: 500, fontSize: typeScale.hero, lineHeight: 1.05 },
    h2: { fontWeight: 500, fontSize: typeScale.title, lineHeight: 1.2 },
    h3: { fontWeight: 500, fontSize: typeScale.lead, lineHeight: 1.35 },
    body1: { fontSize: typeScale.body, lineHeight: 1.45 },
    body2: { fontSize: typeScale.caption, lineHeight: 1.5 },
    caption: { fontSize: typeScale.caption, lineHeight: 1.5 },
    button: { textTransform: "none", fontWeight: 500, letterSpacing: 0, fontSize: typeScale.body },
  },
  components: {
    // No ripples: hover and focus are quiet brass tints and a candlelight ring
    MuiButtonBase: {
      defaultProps: { disableRipple: true, disableTouchRipple: true },
      styleOverrides: {
        root: {
          "&.Mui-focusVisible": {
            outline: `2px solid ${brass.light}`,
            outlineOffset: 3,
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: "none" } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true, color: "primary" },
      styleOverrides: {
        root: { borderRadius: radius.small, minHeight: 44, paddingInline: 12 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.small,
          backgroundColor: navy.panel,
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: brass.dark },
        },
        notchedOutline: { borderColor: outline },
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        paper: {
          marginTop: 4,
          backgroundColor: navy.panel,
          border: `1px solid ${outline}`,
          borderRadius: radius.medium,
          textAlign: "left",
        },
        option: {
          minHeight: 44,
          fontSize: typeScale.body,
          "&.Mui-focused, &.Mui-focused[aria-selected='true']": {
            backgroundColor: "rgba(200, 172, 108, 0.12)",
          },
        },
        noOptions: { fontStyle: "italic", color: creamMuted },
      },
    },
    MuiLink: {
      defaultProps: { color: "inherit", underline: "always" },
      styleOverrides: {
        root: {
          textUnderlineOffset: 3,
          textDecorationThickness: 1,
          textDecorationColor: outline,
          "&:hover": { textDecorationColor: "currentColor" },
          "&:focus-visible": {
            outline: `2px solid ${brass.light}`,
            outlineOffset: 2,
            borderRadius: 2,
          },
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          fontKerning: "normal",
          fontVariantLigatures: "common-ligatures",
          WebkitFontSmoothing: "antialiased",
        },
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
          "--hairline": hairline,
          "--outline": outline,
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
