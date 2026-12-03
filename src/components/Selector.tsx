import React, { ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  Box,
  Checkbox,
  Fab,
  IconButton,
  Paper,
  Radio,
  Slide,
  Tooltip,
  Typography,
  useMediaQuery,
  Zoom,
} from "@mui/material";
import { CloseIcon, MenuBookIcon } from "./icons";
import { elevation, m3, motion, shape, stateLayer } from "../theme";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

export interface LanguageToggle {
  value: ExtraLanguage;
  label: string;
  on: boolean;
}

interface Props {
  selectedNusach: Nusach;
  nusachimOptions: Option<Nusach>[];
  setNusach: Setter<Nusach>;
  /** Only languages some text has; the group is hidden when empty */
  languageToggles: LanguageToggle[];
  toggleLanguage: Setter<ExtraLanguage>;
}

const title = "Nusach and languages";

/** M3's expanded window class: room for a side sheet beside the texts */
const sideSheetQuery = "(min-width: 840px)";
const sideSheetWidth = 360;

/** How far down a drag on the bottom sheet's handle closes it (px) */
const dragToClose = 80;

/**
 * A round FAB that opens the nusach and language choices in a non-modal
 * sheet: a standard side sheet on wide screens (the page makes room for it)
 * and a standard bottom sheet on phones. Neither has a scrim or traps focus,
 * so the page stays scrollable and usable. Escape or the close button closes
 * the sheet, and focus goes back to the FAB.
 *
 * While open, the sheet's size is on :root as `--side-sheet-width` or
 * `--bottom-sheet-height`, so the page can make room (MaozTzur.css).
 */
export function Selector(props: Props) {
  const wide = useMediaQuery(sideSheetQuery, { noSsr: true });
  const reducedMotion = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const wasOpen = useRef(false);
  const fabRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetId = useId();
  const headingId = useId();

  // Focus moves into the sheet on open, and back to the FAB on close
  useEffect(() => {
    if (open) sheetRef.current?.focus();
    else if (wasOpen.current) fabRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  // Tell the page how much room the sheet takes
  useLayoutEffect(() => {
    const root = document.documentElement.style;
    const clear = () => {
      root.removeProperty("--side-sheet-width");
      root.removeProperty("--bottom-sheet-height");
    };
    if (!open) return clear();
    if (wide) {
      root.setProperty("--side-sheet-width", `${sideSheetWidth}px`);
      return clear;
    }
    const sheet = sheetRef.current;
    if (!sheet || typeof ResizeObserver === "undefined") return clear;
    const observer = new ResizeObserver(() =>
      root.setProperty("--bottom-sheet-height", `${sheet.offsetHeight}px`)
    );
    observer.observe(sheet);
    return () => {
      observer.disconnect();
      clear();
    };
  }, [open, wide]);

  const close = () => setOpen(false);
  const timeout = reducedMotion ? 0 : { enter: motion.enter, exit: motion.exit };

  return (
    <>
      <Zoom in={!open} timeout={reducedMotion ? 0 : undefined}>
        <Box
          sx={{
            position: "fixed",
            zIndex: "speedDial",
            right: { xs: "calc(16px + env(safe-area-inset-right))", sm: "calc(24px + env(safe-area-inset-right))" },
            bottom: { xs: "calc(16px + env(safe-area-inset-bottom))", sm: "calc(24px + env(safe-area-inset-bottom))" },
          }}
        >
          <Tooltip title={title} placement="left" describeChild={false}>
            <Fab
              ref={fabRef}
              aria-label={title}
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls={open ? sheetId : undefined}
              onClick={() => setOpen(true)}
            >
              <MenuBookIcon />
            </Fab>
          </Tooltip>
        </Box>
      </Zoom>

      <Slide
        in={open}
        direction={wide ? "left" : "up"}
        timeout={timeout}
        easing={{ enter: motion.emphasizedDecelerate, exit: motion.emphasizedAccelerate }}
        mountOnEnter
        unmountOnExit
      >
        <Paper
          ref={sheetRef}
          id={sheetId}
          role="dialog"
          aria-modal={false}
          aria-labelledby={headingId}
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close();
            }
          }}
          sx={{
            position: "fixed",
            zIndex: "drawer",
            bgcolor: m3.surfaceContainerLow,
            textAlign: "left",
            overflowY: "auto",
            overscrollBehavior: "contain",
            outline: "none",
            ...(wide
              ? {
                  top: 0,
                  right: 0,
                  bottom: 0,
                  width: sideSheetWidth,
                  borderLeft: `1px solid ${m3.outlineVariant}`,
                  borderRadius: 0,
                  pb: 3,
                }
              : {
                  left: 0,
                  right: 0,
                  bottom: 0,
                  maxHeight: "min(75vh, 640px)",
                  borderTopLeftRadius: shape.extraLarge,
                  borderTopRightRadius: shape.extraLarge,
                  boxShadow: elevation[1],
                  pb: "calc(16px + env(safe-area-inset-bottom))",
                }),
          }}
        >
          {wide ? null : <DragHandle onClose={close} />}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              pl: 3,
              pr: 1.5,
              minHeight: wide ? 72 : 48,
              pt: wide ? 1 : 0,
            }}
          >
            <Typography id={headingId} component="h2" variant="titleLarge" sx={{ flex: 1 }}>
              {title}
            </Typography>
            <IconButton aria-label="Close" onClick={close}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Choices {...props} />
        </Paper>
      </Slide>
    </>
  );
}

/** The bottom sheet's handle: drag it down (or press it) to close */
function DragHandle({ onClose }: { onClose: VoidFunction }) {
  const start = useRef<number | null>(null);
  // A drag that snaps back isn't also a press
  const dragged = useRef(false);

  const sheetOf = (el: Element) => el.closest<HTMLElement>('[role="dialog"]');

  return (
    <Box
      component="button"
      type="button"
      aria-label="Close sheet"
      onClick={() => {
        if (!dragged.current) onClose();
      }}
      onPointerDown={(e: React.PointerEvent<HTMLButtonElement>) => {
        start.current = e.clientY;
        dragged.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e: React.PointerEvent<HTMLButtonElement>) => {
        if (start.current === null) return;
        const dy = Math.max(0, e.clientY - start.current);
        if (dy > 4) dragged.current = true;
        const sheet = sheetOf(e.currentTarget);
        if (sheet) sheet.style.transform = `translateY(${dy}px)`;
      }}
      onPointerUp={(e: React.PointerEvent<HTMLButtonElement>) => {
        if (start.current === null) return;
        const dy = e.clientY - start.current;
        start.current = null;
        const sheet = sheetOf(e.currentTarget);
        if (dy > dragToClose) {
          e.preventDefault();
          onClose();
        } else if (sheet) {
          sheet.style.transform = "";
        }
      }}
      sx={{
        display: "block",
        width: "100%",
        height: 28,
        p: 0,
        border: 0,
        bgcolor: "transparent",
        cursor: "grab",
        touchAction: "none",
        "&::after": {
          content: '""',
          display: "block",
          width: 32,
          height: 4,
          mx: "auto",
          borderRadius: 2,
          bgcolor: m3.onSurfaceVariant,
          opacity: 0.4,
        },
        "&:focus-visible": { outline: "none" },
        "&:focus-visible::after": { opacity: 1 },
      }}
    />
  );
}

/* The bottom sheet is denser than the side sheet, to leave more of the page
   in view: 48dp rows (still full touch targets) rather than 56dp */
const roomy = `@media ${sideSheetQuery}`;

const subheaderSx = {
  px: 3,
  pt: 1,
  pb: 0.5,
  [roomy]: { pt: 2, pb: 1 },
  color: m3.primary,
} as const;

/** A one-line M3 list item: the whole row is the control's label */
function Row({ control, label }: { control: ReactNode; label: string }) {
  return (
    <Box
      component="label"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        minHeight: 48,
        [roomy]: { minHeight: 56 },
        pl: 2,
        pr: 3,
        cursor: "pointer",
        color: m3.onSurface,
        transition: "background-color 150ms",
        "&:hover": { bgcolor: `rgba(221, 221, 200, ${stateLayer.hover})` },
        "&:has(.Mui-focusVisible)": { bgcolor: `rgba(221, 221, 200, ${stateLayer.focus})` },
      }}
    >
      <Box sx={{ display: "contents", "& .MuiButtonBase-root:hover": { bgcolor: "transparent" } }}>
        {control}
      </Box>
      <Typography component="span" variant="bodyLarge">
        {label}
      </Typography>
    </Box>
  );
}

function Choices({
  nusachimOptions,
  selectedNusach,
  setNusach,
  languageToggles,
  toggleLanguage,
}: Props) {
  const nusachId = useId();
  const languagesId = useId();

  return (
    <>
      <Typography id={nusachId} component="h3" variant="titleSmall" sx={subheaderSx}>
        Nusach
      </Typography>
      <Box role="radiogroup" aria-labelledby={nusachId}>
        {nusachimOptions.map(({ value, label }) => (
          <Row
            key={value}
            label={label}
            control={
              <Radio
                disableRipple
                name={nusachId}
                value={value}
                checked={value === selectedNusach}
                onChange={() => setNusach(value)}
              />
            }
          />
        ))}
      </Box>

      {languageToggles.length > 0 && (
        <Box component="section" aria-labelledby={languagesId} sx={{ mt: 1 }}>
          <Typography id={languagesId} component="h3" variant="titleSmall" sx={subheaderSx}>
            Alongside the Hebrew
          </Typography>
          {languageToggles.map(({ value, label, on }) => (
            <Row
              key={value}
              label={label}
              control={<Checkbox disableRipple checked={on} onChange={() => toggleLanguage(value)} />}
            />
          ))}
        </Box>
      )}
    </>
  );
}
