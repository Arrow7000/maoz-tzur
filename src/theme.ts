import type { CSSProperties } from "react";
import { createTheme } from "@mui/material/styles";

/**
 * The site's Material 3 theme: a dark scheme built from the menorah's brass
 * (primary), a deep navy (surfaces) and the site's cream (text).
 *
 * The tonal palettes were generated once with Google's
 * material-color-utilities (DynamicScheme, tonal spot, dark): primary and
 * secondary from brass #c8ac6c (hue 88, chroma 28), neutral and neutral
 * variant from navy #222233 (hue 286, chroma 16 / 18). Two roles are then set
 * by hand to keep the site's identity: the page and its containers sit two
 * tones deeper than M3's defaults (surface tone 4, containers 2 / 8 / 11 / 16 /
 * 21), text is the site's cream (on-surface-variant: cream at tone 78) rather
 * than the navy palette's tones 90 / 80, and outline-variant is tone 28.
 *
 * Every role is also on :root as `--md-sys-color-<role>` (e.g.
 * `--md-sys-color-surface-container-low`) for the plain CSS files, and the type
 * scale as `--md-sys-typescale-<style>-<property>`.
 */
export const m3 = {
  primary: "#e1c381",
  onPrimary: "#3e2e00",
  primaryContainer: "#58440e",
  onPrimaryContainer: "#fedf9a",
  inversePrimary: "#725c24",
  secondary: "#d7c5a0",
  onSecondary: "#3a2f15",
  secondaryContainer: "#52452a",
  onSecondaryContainer: "#f4e0bb",
  tertiary: "#c4c3eb",
  onTertiary: "#2d2d4d",
  tertiaryContainer: "#444465",
  onTertiaryContainer: "#e2dfff",
  error: "#ffb4ab",
  onError: "#690005",
  errorContainer: "#93000a",
  onErrorContainer: "#ffdad6",
  /** The page: navy tone 4 */
  surface: "#0c0c1e",
  surfaceDim: "#0c0c1e",
  surfaceBright: "#38374b",
  surfaceContainerLowest: "#060616",
  surfaceContainerLow: "#161628",
  surfaceContainer: "#1c1c2e",
  surfaceContainerHigh: "#262639",
  surfaceContainerHighest: "#313144",
  /** The site's cream */
  onSurface: "#ddddc8",
  /** Cream, one step down (tone 78) */
  onSurfaceVariant: "#c2c2ae",
  surfaceVariant: "#45455c",
  outline: "#8f8ea9",
  outlineVariant: "#404057",
  inverseSurface: "#ddddc8",
  inverseOnSurface: "#262639",
  scrim: "#000000",
  shadow: "#000000",
} as const;

export type ColorRole = keyof typeof m3;

/** The brass of the menorah itself, for the selection highlight */
export const brass = { main: "#c8ac6c", ink: "#1a1408" };

export const fonts = {
  /** All Latin text: UI, headings, transliteration and English */
  ui: '"Google Sans Flex Variable", "Google Sans", Roboto, system-ui, -apple-system, "Segoe UI", sans-serif',
  /** The Hebrew liturgy: Culmus Shofar (public/fonts, declared in global.css) */
  hebrew: '"shofar", "david_clm", "Alef", serif',
};

/** M3 state layer opacities */
export const stateLayer = { hover: 0.08, focus: 0.1, pressed: 0.1, dragged: 0.16 };

/** M3 elevation levels (shadows), for raised components */
export const elevation = [
  "none",
  "0 1px 2px 0 rgba(0,0,0,.3), 0 1px 3px 1px rgba(0,0,0,.15)",
  "0 1px 2px 0 rgba(0,0,0,.3), 0 2px 6px 2px rgba(0,0,0,.15)",
  "0 1px 3px 0 rgba(0,0,0,.3), 0 4px 8px 3px rgba(0,0,0,.15)",
  "0 2px 3px 0 rgba(0,0,0,.3), 0 6px 10px 4px rgba(0,0,0,.15)",
  "0 4px 4px 0 rgba(0,0,0,.3), 0 8px 12px 6px rgba(0,0,0,.15)",
] as const;

/** M3 shape scale (corner radii, px) */
export const shape = {
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  extraLarge: 28,
  full: 999,
} as const;

/** M3 motion: easing curves and durations */
export const motion = {
  emphasized: "cubic-bezier(0.2, 0, 0, 1)",
  emphasizedDecelerate: "cubic-bezier(0.05, 0.7, 0.1, 1)",
  emphasizedAccelerate: "cubic-bezier(0.3, 0, 0.8, 0.15)",
  standard: "cubic-bezier(0.2, 0, 0, 1)",
  /** Entering: medium 4 */
  enter: 400,
  /** Leaving: short 4 */
  exit: 200,
};

type TypeStyle = Required<
  Pick<CSSProperties, "fontSize" | "lineHeight" | "letterSpacing" | "fontWeight">
>;

const style = (size: number, line: number, tracking: number, weight = 400): TypeStyle => ({
  fontSize: `${size / 16}rem`,
  lineHeight: `${line / 16}rem`,
  letterSpacing: `${tracking / size}em`,
  fontWeight: weight,
});

/** The M3 type scale (size / line height / tracking in px, as in the spec) */
export const typeScale = {
  displayLarge: style(57, 64, -0.25),
  displayMedium: style(45, 52, 0),
  displaySmall: style(36, 44, 0),
  headlineLarge: style(32, 40, 0),
  headlineMedium: style(28, 36, 0),
  headlineSmall: style(24, 32, 0),
  titleLarge: style(22, 28, 0),
  titleMedium: style(16, 24, 0.15, 500),
  titleSmall: style(14, 20, 0.1, 500),
  bodyLarge: style(16, 24, 0.5),
  bodyMedium: style(14, 20, 0.25),
  bodySmall: style(12, 16, 0.4),
  labelLarge: style(14, 20, 0.1, 500),
  labelMedium: style(12, 16, 0.5, 500),
  labelSmall: style(11, 16, 0.5, 500),
};

export type TypeScaleStyle = keyof typeof typeScale;

declare module "@mui/material/styles" {
  interface TypographyVariants extends Record<TypeScaleStyle, CSSProperties> {}
  interface TypographyVariantsOptions extends Partial<Record<TypeScaleStyle, CSSProperties>> {}
}

declare module "@mui/material/Typography" {
  interface TypographyPropsVariantOverrides extends Record<TypeScaleStyle, true> {}
}

declare module "@mui/material/Button" {
  interface ButtonPropsVariantOverrides {
    /** M3 filled tonal button */
    tonal: true;
  }
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const cssVariables = {
  "--font-ui": fonts.ui,
  "--font-hebrew": fonts.hebrew,
  ...Object.fromEntries(
    Object.entries(m3).map(([role, hex]) => [`--md-sys-color-${kebab(role)}`, hex])
  ),
  ...Object.fromEntries(
    Object.entries(typeScale).flatMap(([name, s]) =>
      Object.entries(s).map(([prop, value]) => [
        `--md-sys-typescale-${kebab(name)}-${kebab(prop).replace("font-", "")}`,
        String(value),
      ])
    )
  ),
  "--md-sys-motion-emphasized": motion.emphasized,
};

/** A colour with an M3 state layer of `layer` at `opacity` on top */
export const withLayer = (base: string, layer: string, opacity: number) =>
  `color-mix(in srgb, ${layer} ${opacity * 100}%, ${base})`;

export const theme = createTheme({
  cssVariables: true,
  focusVisible: { outlineColor: m3.onSurface },
  palette: {
    mode: "dark",
    primary: {
      light: m3.onPrimaryContainer,
      main: m3.primary,
      dark: m3.primaryContainer,
      contrastText: m3.onPrimary,
    },
    secondary: {
      main: m3.secondary,
      dark: m3.secondaryContainer,
      contrastText: m3.onSecondary,
    },
    error: { main: m3.error, contrastText: m3.onError },
    background: {
      default: m3.surface,
      paper: m3.surfaceContainer,
    },
    text: {
      primary: m3.onSurface,
      secondary: m3.onSurfaceVariant,
      disabled: "rgba(221, 221, 200, 0.38)",
    },
    divider: m3.outlineVariant,
    action: {
      hoverOpacity: stateLayer.hover,
      focusOpacity: stateLayer.focus,
      activatedOpacity: stateLayer.pressed,
      disabledOpacity: 0.38,
    },
  },
  shape: { borderRadius: shape.medium },
  spacing: 8,
  transitions: {
    easing: {
      easeInOut: motion.standard,
      easeOut: motion.emphasizedDecelerate,
      easeIn: motion.emphasizedAccelerate,
      sharp: motion.standard,
    },
  },
  typography: {
    fontFamily: fonts.ui,
    htmlFontSize: 16,
    ...typeScale,
    h1: typeScale.displaySmall,
    h2: typeScale.headlineSmall,
    h3: typeScale.titleLarge,
    h4: typeScale.titleMedium,
    h5: typeScale.titleSmall,
    h6: typeScale.titleSmall,
    subtitle1: typeScale.titleMedium,
    subtitle2: typeScale.titleSmall,
    body1: typeScale.bodyLarge,
    body2: typeScale.bodyMedium,
    caption: typeScale.bodySmall,
    overline: typeScale.labelSmall,
    button: { ...typeScale.labelLarge, textTransform: "none" },
  },
  components: {
    MuiTypography: {
      defaultProps: {
        variantMapping: {
          displayLarge: "h1",
          displayMedium: "h1",
          displaySmall: "h1",
          headlineLarge: "h2",
          headlineMedium: "h2",
          headlineSmall: "h2",
          titleLarge: "h3",
          titleMedium: "h3",
          titleSmall: "h4",
          bodyLarge: "p",
          bodyMedium: "p",
          bodySmall: "p",
          labelLarge: "span",
          labelMedium: "span",
          labelSmall: "span",
        },
      },
    },
    // Dark surfaces are tonal (surface-container tiers), never MUI's white
    // elevation overlay
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: "none" } },
    },
    MuiButtonBase: {
      defaultProps: { disableTouchRipple: false },
    },
    // M3 buttons: 40dp, full pill, label-large
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: shape.full,
          minHeight: 40,
          paddingInline: 24,
          "& .MuiButton-startIcon": { marginLeft: -8, marginRight: 8 },
          "& .MuiButton-endIcon": { marginLeft: 8, marginRight: -8 },
          "& .MuiButton-icon > *:nth-of-type(1)": { fontSize: 18 },
        },
        text: {
          paddingInline: 12,
          "& .MuiButton-startIcon": { marginLeft: -4 },
          "& .MuiButton-endIcon": { marginRight: -4 },
        },
        outlined: { borderColor: m3.outline },
        // M3 filled button: primary, with an on-primary state layer
        contained: {
          "&:hover": {
            backgroundColor: withLayer(m3.primary, m3.onPrimary, stateLayer.hover),
            boxShadow: elevation[1],
          },
          "&.Mui-focusVisible": {
            backgroundColor: withLayer(m3.primary, m3.onPrimary, stateLayer.focus),
          },
          "&.Mui-disabled": {
            backgroundColor: "rgba(221, 221, 200, 0.12)",
            color: "rgba(221, 221, 200, 0.38)",
          },
        },
      },
      variants: [
        {
          props: { variant: "tonal" },
          style: {
            backgroundColor: m3.secondaryContainer,
            color: m3.onSecondaryContainer,
            "&:hover": {
              backgroundColor: withLayer(m3.secondaryContainer, m3.onSecondaryContainer, stateLayer.hover),
              boxShadow: elevation[1],
            },
            "&.Mui-focusVisible": {
              backgroundColor: withLayer(m3.secondaryContainer, m3.onSecondaryContainer, stateLayer.focus),
            },
            "&.Mui-disabled": {
              backgroundColor: "rgba(221, 221, 200, 0.12)",
              color: "rgba(221, 221, 200, 0.38)",
            },
          },
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: m3.onSurfaceVariant,
          "&:hover": { backgroundColor: `rgba(194, 194, 174, ${stateLayer.hover})` },
        },
        sizeMedium: { width: 40, height: 40, padding: 8 },
      },
    },
    // M3 FAB, primary container colours (round, as the site's opener)
    MuiFab: {
      styleOverrides: {
        root: {
          backgroundColor: m3.primaryContainer,
          color: m3.onPrimaryContainer,
          boxShadow: elevation[3],
          "&:hover": {
            backgroundColor: withLayer(m3.primaryContainer, m3.onPrimaryContainer, stateLayer.hover),
            boxShadow: elevation[4],
          },
          "&.Mui-focusVisible": {
            backgroundColor: withLayer(m3.primaryContainer, m3.onPrimaryContainer, stateLayer.focus),
            boxShadow: elevation[3],
          },
          "&:active": { boxShadow: elevation[3] },
          "& .MuiSvgIcon-root": { fontSize: 24 },
        },
        circular: { width: 56, height: 56, borderRadius: shape.full },
        extended: { height: 56, borderRadius: shape.large, paddingInline: 16, gap: 12 },
      },
    },
    // M3 plain tooltip
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          ...typeScale.bodySmall,
          backgroundColor: m3.inverseSurface,
          color: m3.inverseOnSurface,
          borderRadius: shape.extraSmall,
          padding: "4px 8px",
          minHeight: 24,
          display: "flex",
          alignItems: "center",
        },
      },
    },
    MuiRadio: {
      styleOverrides: {
        root: { padding: 8, color: m3.onSurfaceVariant },
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: { padding: 8, color: m3.onSurfaceVariant },
      },
    },
    MuiDivider: {
      styleOverrides: { root: { borderColor: m3.outlineVariant } },
    },
    // M3 outlined text field: extra-small corners
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: shape.extraSmall,
          ...typeScale.bodyLarge,
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: m3.onSurface },
        },
        notchedOutline: { borderColor: m3.outline },
      },
    },
    MuiInputLabel: {
      styleOverrides: { root: { color: m3.onSurfaceVariant } },
    },
    // M3 menu: surface container, extra-small corners, level 2
    MuiAutocomplete: {
      styleOverrides: {
        paper: {
          backgroundColor: m3.surfaceContainer,
          borderRadius: shape.extraSmall,
          boxShadow: elevation[2],
          textAlign: "left",
          marginTop: 4,
        },
        listbox: { paddingBlock: 8 },
        option: {
          ...typeScale.bodyLarge,
          minHeight: 48,
          "&.Mui-focused": { backgroundColor: `rgba(221, 221, 200, ${stateLayer.hover})` },
        },
        noOptions: { ...typeScale.bodyLarge, color: m3.onSurfaceVariant },
      },
    },
    // M3 snackbar: inverse surface, extra-small corners, level 3
    MuiSnackbarContent: {
      styleOverrides: {
        root: {
          ...typeScale.bodyMedium,
          backgroundColor: m3.inverseSurface,
          color: m3.inverseOnSurface,
          borderRadius: shape.extraSmall,
          boxShadow: elevation[3],
          padding: "6px 16px",
          minHeight: 48,
        },
        message: { padding: "8px 0" },
      },
    },
    MuiLink: {
      defaultProps: { color: "inherit", underline: "always" },
      styleOverrides: {
        root: {
          textUnderlineOffset: 3,
          textDecorationColor: m3.outline,
          "&:hover": { textDecorationColor: "currentColor" },
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        // Dark ink on brass: readable on every surface and text colour
        "::selection": {
          backgroundColor: brass.main,
          color: brass.ink,
          textShadow: "none",
        },
        ":root": cssVariables,
      },
    },
  },
});
