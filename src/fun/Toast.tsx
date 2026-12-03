import React, { useCallback, useEffect, useRef, useState } from "react";
import { Box, Snackbar, SnackbarContent } from "@mui/material";
import { useTheme } from "@mui/material/styles";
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
 * A snackbar above the bottom of the screen (clear of the nusach button on
 * phones). The live region is always mounted so screen readers announce each
 * new message. It never takes clicks, so it can't get in the way of the text
 * behind it.
 */
export function Toast({ toast }: { toast: ShownToast | null }) {
  const theme = useTheme();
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
          bottom: {
            // Above the 56px nusach button and its margin
            xs: `calc(${theme.spacing(11)} + env(safe-area-inset-bottom))`,
            sm: `calc(${theme.spacing(3)} + env(safe-area-inset-bottom))`,
          },
        }}
      >
        <SnackbarContent
          // The wrapper above is the live region; no second announcement
          role="none"
          sx={{
            justifyContent: "center",
            textAlign: "center",
            "& .MuiSnackbarContent-message": {
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 0.25,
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
                    fontSize: typeScale.bodyLarge.fontSize,
                    fontWeight: 600,
                    "&:lang(he)": {
                      fontFamily: "var(--font-hebrew)",
                      fontSize: "1.5rem",
                      fontWeight: 700,
                      lineHeight: 1.2,
                    },
                  }}
                >
                  {shown.text}
                </Box>
                {shown.detail && (
                  <Box component="span" sx={{ fontSize: typeScale.bodyMedium.fontSize, opacity: 0.8 }}>
                    {shown.detail}
                  </Box>
                )}
              </React.Fragment>
            )
          }
        />
      </Snackbar>
    </div>
  );
}
