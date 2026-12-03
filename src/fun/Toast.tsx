import React, { useCallback, useEffect, useRef, useState } from "react";
import { Box, Snackbar, SnackbarContent } from "@mui/material";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { brass, cream, creamMuted, navy, outline, radius, typeScale } from "../theme";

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
 * A small pill at the bottom of the screen, above the text options button
 * (so the 8th night's toast never hides the menorah). The live region is always mounted so screen readers announce each
 * new message. It never takes clicks, so it can't get in the way of the text
 * behind it.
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
          // Above the 52px button and its 16-24px margin
          bottom: {
            xs: "calc(84px + env(safe-area-inset-bottom))",
            sm: "calc(24px + env(safe-area-inset-bottom))",
          },
          // Centred and only as wide as its words, on phones too
          left: "50%",
          right: "auto",
          transform: "translateX(-50%)",
          width: "max-content",
          maxWidth: "calc(100vw - 32px)",
        }}
      >
        <SnackbarContent
          // The wrapper above is the live region; no second announcement
          role="none"
          sx={{
            flexGrow: 0,
            minWidth: 0,
            px: 2.5,
            py: 0.75,
            justifyContent: "center",
            textAlign: "center",
            bgcolor: navy.panel,
            color: cream,
            border: `1px solid ${outline}`,
            borderRadius: `${radius.large}px`,
            boxShadow: "none",
            "& .MuiSnackbarContent-message": {
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 0.25,
              py: 0.5,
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
                    fontSize: "var(--type-lead)",
                    fontWeight: 500,
                    lineHeight: 1.2,
                    color: brass.light,
                    "&:lang(he)": {
                      fontFamily: "var(--font-hebrew)",
                      fontSize: typeScale.liturgy,
                      fontWeight: 700,
                    },
                  }}
                >
                  {shown.text}
                </Box>
                {shown.detail && (
                  <Box
                    component="span"
                    sx={{ fontSize: typeScale.caption, fontStyle: "italic", color: creamMuted }}
                  >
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
