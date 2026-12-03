import React, { useCallback, useEffect, useRef, useState } from "react";
import { Box, Snackbar, SnackbarContent } from "@mui/material";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { typeScale } from "../theme";

export interface ToastMessage {
  text: string;
  /** e.g. "he" when `text` is Hebrew */
  lang?: string;
  /** A smaller line under the text */
  detail?: string;
}

export type ShowToast = (message: ToastMessage) => void;

interface ShownToast extends ToastMessage {
  id: number;
}

/** The toast to show (if any), and a function to show one for `duration` ms */
export function useToast(duration = 4500): [ShownToast | null, ShowToast] {
  const [toast, setToast] = useState<ShownToast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const nextId = useRef(0);

  const show = useCallback<ShowToast>(
    (message) => {
      clearTimeout(timer.current);
      setToast({ ...message, id: nextId.current++ });
      timer.current = setTimeout(() => setToast(null), duration);
    },
    [duration]
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return [toast, show];
}

/**
 * An M3 snackbar: inverse surface, compact, never full width (16dp side
 * margins, at most 560dp), and above the FAB on phones. The live region is
 * always mounted so screen readers announce each new message. It never takes
 * clicks, so it can't get in the way of the text behind it.
 */
export function Toast({ toast }: { toast: ShownToast | null }) {
  const reducedMotion = usePrefersReducedMotion();
  // Keep showing the last message while the snackbar fades out
  const last = useRef(toast);
  if (toast) last.current = toast;
  const shown = toast ?? last.current;

  return (
    <div role="status" aria-live="polite">
      <Snackbar
        open={toast !== null}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        transitionDuration={reducedMotion ? 0 : undefined}
        sx={{
          pointerEvents: "none",
          left: { xs: 16, sm: "50%" },
          right: { xs: 16, sm: "auto" },
          justifyContent: "center",
          // M3: a snackbar sits above the FAB. Until the screen is wide enough
          // that a 560dp snackbar can't reach the FAB's column, stack it 16dp
          // above the FAB (56dp + its margin); wider, it sits on the FAB's
          // baseline, centred
          bottom: "calc(88px + env(safe-area-inset-bottom))",
          "@media (min-width: 600px)": {
            bottom: "calc(96px + env(safe-area-inset-bottom))",
          },
          "@media (min-width: 840px)": {
            bottom: "calc(24px + env(safe-area-inset-bottom))",
          },
        }}
      >
        <SnackbarContent
          // The wrapper above is the live region; no second announcement
          role="none"
          sx={{
            // Phones: the full width between the 16dp margins, lined up with
            // the FAB's edge; wider: as wide as the message
            flexGrow: { xs: 1, sm: 0 },
            minWidth: { xs: 0, sm: 288 },
            maxWidth: 560,
            textAlign: "start",
            "& .MuiSnackbarContent-message": {
              display: "flex",
              alignItems: "center",
              gap: 1.5,
            },
          }}
          message={
            shown && (
              <React.Fragment key={shown.id}>
                <Box
                  component="span"
                  lang={shown.lang}
                  dir="auto"
                  sx={{
                    ...typeScale.labelLarge,
                    flexShrink: 0,
                    whiteSpace: "nowrap",
                    "&:lang(he)": {
                      fontFamily: "var(--font-hebrew)",
                      fontSize: "1.75rem",
                      fontWeight: 700,
                      lineHeight: 1,
                      letterSpacing: 0,
                    },
                  }}
                >
                  {shown.text}
                </Box>
                {shown.detail && <Box component="span">{shown.detail}</Box>}
              </React.Fragment>
            )
          }
        />
      </Snackbar>
    </div>
  );
}
