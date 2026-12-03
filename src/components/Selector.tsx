import { useLocalStorage } from "../hooks/useLocalStorage";
import React, { ReactNode, useEffect, useId, useRef, useState } from "react";
import { Box, ButtonBase, Fade, IconButton } from "@mui/material";
import { keyframes } from "@emotion/react";
import { CloseIcon } from "./icons";
import { brass, cream, creamMuted, navy, outline, radius, typeScale } from "../theme";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

export interface LanguageToggle {
  value: ExtraLanguage;
  label: string;
  on: boolean;
  /** The start of the first text in this language, previewed in its style */
  sample?: string;
}

interface Props {
  selectedNusach: Nusach;
  nusachimOptions: Option<Nusach>[];
  setNusach: Setter<Nusach>;
  /** Only languages some text has; the group is hidden when empty */
  languageToggles: LanguageToggle[];
  toggleLanguage: Setter<ExtraLanguage>;
}

const title = "Nusach & languages";
const accessibleTitle = "Nusach and languages";

/** The FAB's size and its distance from the screen's edges */
const fabSize = 52;
const edge = { xs: 16, sm: 24 };
const atEdge = (px: number, side: "right" | "bottom") =>
  `calc(${px}px + env(safe-area-inset-${side}))`;

/** How far down the page the FAB's label stays visible */
const labelScrollLimit = 160;

const rise = keyframes`
  from { transform: translateY(12px); }
  to { transform: none; }
`;

/**
 * A small round button with a typographic glyph (Latin A, Hebrew alef) that
 * opens the nusach and language choices. The panel is not modal: no backdrop,
 * no focus trap, and the page behind it keeps scrolling and reflows as you
 * choose. ✕, Escape or the button again close it, and focus goes back to the
 * button.
 */
export function Selector(props: Props) {
  const reducedMotion = usePrefersReducedMotion();
  const [open, setOpen] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const headingId = useId();

  // The label beside the button shows on the first screen, then gets out of
  // the way of the text
  const [nearTop, setNearTop] = useState(true);
  // Once someone has opened the panel they know what the button does
  const [seenPanel, setSeenPanel] = useLocalStorage("seenTextOptions");
  useEffect(() => {
    const onScroll = () => setNearTop(window.scrollY < labelScrollLimit);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = () => {
    setOpen(false);
    fabRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const inside =
        panelRef.current?.contains(document.activeElement) ||
        document.activeElement === fabRef.current ||
        document.activeElement === document.body;
      if (inside) close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <ButtonBase
        ref={fabRef}
        onClick={() => {
          setOpen((o) => !o);
          if (!seenPanel) setSeenPanel("1");
        }}
        aria-label={accessibleTitle}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        data-label-shown={nearTop && !open && !seenPanel ? "" : undefined}
        sx={{
          position: "fixed",
          zIndex: "fab",
          right: { xs: atEdge(edge.xs, "right"), sm: atEdge(edge.sm, "right") },
          bottom: { xs: atEdge(edge.xs, "bottom"), sm: atEdge(edge.sm, "bottom") },
          gap: 1.25,
          borderRadius: fabSize / 2,
          "&.Mui-focusVisible": { outline: "none" },
          "&.Mui-focusVisible .Fab-disc": {
            outline: `2px solid ${brass.light}`,
            outlineOffset: 3,
          },
          // The label: on the first screen, and on hover or keyboard focus
          "& .Fab-label": {
            opacity: 0,
            transform: "translateX(6px)",
            pointerEvents: "none",
            transition: reducedMotion ? "none" : "opacity 200ms, transform 200ms",
          },
          "&[data-label-shown] .Fab-label, &.Mui-focusVisible .Fab-label": {
            opacity: 1,
            transform: "none",
          },
          "@media (hover: hover)": {
            "&:hover .Fab-label": { opacity: 1, transform: "none" },
            "&:hover .Fab-disc": { borderColor: brass.main },
          },
          "&[aria-expanded=true] .Fab-label": { opacity: 0 },
        }}
      >
        <Box
          component="span"
          className="Fab-label"
          aria-hidden="true"
          sx={{
            px: 1.5,
            py: 0.75,
            borderRadius: radius.small,
            bgcolor: navy.panel,
            border: `1px solid ${outline}`,
            color: cream,
            fontSize: typeScale.body,
            lineHeight: 1.2,
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </Box>
        <Box
          component="span"
          className="Fab-disc"
          sx={{
            width: fabSize,
            height: fabSize,
            flex: "none",
            display: "grid",
            placeItems: "center",
            borderRadius: "50%",
            bgcolor: open ? brass.main : navy.panel,
            color: open ? brass.ink : brass.main,
            border: `1px solid ${open ? brass.main : outline}`,
            // Midnight around it, so it lifts off the text without a shadow
            boxShadow: `0 0 0 4px ${navy.deep}`,
            transition: reducedMotion ? "none" : "background-color 150ms, color 150ms",
          }}
        >
          {open ? <CloseIcon sx={{ fontSize: 22 }} /> : <TextGlyph />}
        </Box>
      </ButtonBase>

      <Fade
        in={open}
        timeout={reducedMotion ? 0 : { enter: 180, exit: 120 }}
        unmountOnExit
        // Into the panel: the chosen nusach, so arrow keys move between them
        onEnter={() =>
          panelRef.current?.querySelector<HTMLElement>("input:checked")?.focus()
        }
      >
        <Box
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-labelledby={headingId}
          sx={{
            position: "fixed",
            zIndex: "drawer",
            // Above the button, which stays visible to close it
            bottom: {
              xs: `calc(${edge.xs + fabSize + 12}px + env(safe-area-inset-bottom))`,
              sm: `calc(${edge.sm + fabSize + 12}px + env(safe-area-inset-bottom))`,
            },
            right: { xs: atEdge(12, "right"), sm: atEdge(edge.sm, "right") },
            left: { xs: "calc(12px + env(safe-area-inset-left))", sm: "auto" },
            width: { sm: 340 },
            maxHeight: {
              xs: `calc(100dvh - ${edge.xs + fabSize + 12 + 24}px - env(safe-area-inset-top) - env(safe-area-inset-bottom))`,
              sm: `calc(100dvh - ${edge.sm + fabSize + 12 + 48}px)`,
            },
            overflowY: "auto",
            overscrollBehavior: "contain",
            textAlign: "left",
            bgcolor: navy.panel,
            border: `1px solid ${outline}`,
            borderRadius: `${radius.large}px`,
            px: 1,
            pt: 0.5,
            pb: 1.5,
            animation: reducedMotion ? "none" : `${rise} 180ms ease-out`,
          }}
        >
          <Panel {...props} headingId={headingId} onClose={close} />
        </Box>
      </Fade>
    </>
  );
}

/** "Aא": Latin and Hebrew type, for the texts' nusach and languages */
function TextGlyph() {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{ display: "flex", alignItems: "baseline", lineHeight: 1, mt: "2px" }}
    >
      <Box component="span" sx={{ fontSize: 23, fontWeight: 500 }}>
        A
      </Box>
      <Box
        component="span"
        lang="he"
        sx={{ fontFamily: "var(--font-hebrew)", fontSize: 21, ml: "1px" }}
      >
        א
      </Box>
    </Box>
  );
}

/** A rubric, the siddur's way of marking what isn't said: italic brass */
const Legend = ({ children }: { children: ReactNode }) => (
  <Box
    component="legend"
    sx={{
      p: 0,
      px: 1.25,
      mb: 0.5,
      fontStyle: "italic",
      fontSize: typeScale.body,
      color: brass.main,
    }}
  >
    {children}
  </Box>
);

const visuallyHidden = {
  position: "absolute",
  opacity: 0,
  width: 1,
  height: 1,
  margin: 0,
  pointerEvents: "none",
} as const;

/** One choice: the whole row is the label for a hidden native input */
function Choice({
  type,
  name,
  checked,
  onChange,
  label,
  sample,
  sampleStyle,
}: {
  type: "radio" | "checkbox";
  name?: string;
  checked: boolean;
  onChange: VoidFunction;
  label: string;
  sample?: string;
  sampleStyle?: object;
}) {
  const sampleId = useId();
  return (
    <Box
      component="label"
      sx={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        minHeight: 44,
        px: 1.25,
        // The mark leads, so the names line up
        "& > .Choice-mark": { order: -1, alignSelf: sample ? "flex-start" : "center", mt: sample ? "3px" : 0 },
        py: sample ? 1 : 0.5,
        borderRadius: `${radius.medium}px`,
        cursor: "pointer",
        color: checked ? cream : creamMuted,
        "&:hover": { bgcolor: "action.hover", color: cream },
        "&:has(input:focus-visible)": {
          outline: `2px solid ${brass.light}`,
          outlineOffset: -2,
        },
      }}
    >
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={onChange}
        aria-label={label}
        aria-describedby={sample ? sampleId : undefined}
        style={visuallyHidden}
      />
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        <Box
          component="span"
          sx={{ display: "block", fontSize: typeScale.gloss, lineHeight: 1.3 }}
        >
          {label}
        </Box>
        {sample && (
          <Box
            component="span"
            id={sampleId}
            sx={{
              display: "block",
              mt: 0.25,
              fontSize: typeScale.small,
              lineHeight: 1.35,
              color: creamMuted,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              ...sampleStyle,
            }}
          >
            {sample}
          </Box>
        )}
      </Box>
      <Mark type={type} checked={checked} />
    </Box>
  );
}

/** A hairline ring (radio) or square (checkbox), brass when chosen */
function Mark({ type, checked }: { type: "radio" | "checkbox"; checked: boolean }) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      className="Choice-mark"
      sx={{
        width: 20,
        height: 20,
        flex: "none",
        display: "grid",
        placeItems: "center",
        borderRadius: type === "radio" ? "50%" : "5px",
        border: `1px solid ${checked ? brass.main : outline}`,
        bgcolor: type === "checkbox" && checked ? brass.main : "transparent",
        color: brass.ink,
      }}
    >
      {checked &&
        (type === "radio" ? (
          <Box
            component="span"
            sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: brass.main }}
          />
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M2.5 6.2 5 8.6l4.6-5.2"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ))}
    </Box>
  );
}

const sampleStyles: Record<ExtraLanguage, object> = {
  transliteration: { fontStyle: "italic", color: cream, opacity: 0.85 },
  english: {},
};

function Panel({
  nusachimOptions,
  selectedNusach,
  setNusach,
  languageToggles,
  toggleLanguage,
  headingId,
  onClose,
}: Props & { headingId: string; onClose: VoidFunction }) {
  const radioName = useId();
  const fieldset = { border: 0, m: 0, p: 0, minWidth: 0 } as const;

  return (
    <>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pl: 1.25,
        }}
      >
        <Box
          component="h2"
          id={headingId}
          sx={{ m: 0, fontSize: typeScale.lead, fontWeight: 500, color: cream }}
        >
          {title}
        </Box>
        <IconButton
          aria-label="Close"
          onClick={onClose}
          sx={{ width: 44, height: 44, color: creamMuted, "&:hover": { color: cream } }}
        >
          <CloseIcon sx={{ fontSize: 20 }} />
        </IconButton>
      </Box>

      <Box component="fieldset" sx={fieldset}>
        <Legend>Nusach</Legend>
        {/* Two columns keep the sheet short on a phone; one on wider screens */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr 1fr", sm: "1fr" },
            columnGap: 0.5,
          }}
        >
          {nusachimOptions.map(({ value, label }) => (
            <Choice
              key={value}
              type="radio"
              name={radioName}
              checked={value === selectedNusach}
              onChange={() => setNusach(value)}
              label={label}
            />
          ))}
        </Box>
      </Box>

      {languageToggles.length > 0 && (
        <Box component="fieldset" sx={{ ...fieldset, mt: 2 }}>
          <Legend>Show with the Hebrew</Legend>
          {languageToggles.map(({ value, label, on, sample }) => (
            <Choice
              key={value}
              type="checkbox"
              checked={on}
              onChange={() => toggleLanguage(value)}
              label={label}
              sample={sample}
              sampleStyle={sampleStyles[value]}
            />
          ))}
        </Box>
      )}
    </>
  );
}
