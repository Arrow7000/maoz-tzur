import React, { useState } from "react";
import { Box, Button, Chip, Paper, TextField } from "@mui/material";
import { navy } from "../../theme";
import { getChanukahInfo } from "../../chanukah";
import { addDays, DayKey, firstNightOfChanukah, toDayKey } from "../simulatedDate";

interface Props {
  now: Date;
  /** Whether `now` is a simulated date rather than today */
  simulated: boolean;
  /** null: back to the real date */
  setDay: (day: DayKey | null) => void;
  /** Relight the menorah and show the 8th-night finale again */
  replayFinale: () => void;
}

/** e.g. "Night 3 · Sun 6 Dec" */
export function readout(now: Date): string {
  const info = getChanukahInfo(now);
  const what =
    info.type === "night"
      ? `Night ${info.night}`
      : info.type === "eighthDay"
        ? "8th day"
        : `${info.daysUntil}d to Chanukah`;
  const date = now.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `${what} · ${date.replace(",", "")}`;
}

/** A small chip in the top-left corner for moving the app's date (dev only) */
export function DevDatePanel({ now, simulated, setDay, replayFinale }: Props) {
  const [open, setOpen] = useState(false);
  const day = toDayKey(now);
  const info = getChanukahInfo(now);
  const eighthNight = info.type === "night" && info.night === 8;

  return (
    <Box
      data-testid="dev-date-panel"
      sx={{
        position: "fixed",
        top: "calc(8px + env(safe-area-inset-top))",
        left: 8,
        zIndex: "speedDial",
        maxWidth: "calc(100vw - 16px)",
        textAlign: "left",
      }}
    >
      <Chip
        size="small"
        clickable
        variant="outlined"
        aria-expanded={open}
        title={simulated ? "Simulated date (dev only)" : "Date (dev only)"}
        onClick={() => setOpen((o) => !o)}
        label={
          <>
            {simulated && (
              // A brass dot: the date is simulated
              <Box
                component="span"
                aria-label="Simulated"
                sx={{
                  display: "inline-block",
                  width: 6,
                  height: 6,
                  mr: 0.75,
                  mb: "1px",
                  borderRadius: "50%",
                  bgcolor: "primary.main",
                }}
              />
            )}
            {readout(now)}
          </>
        }
        sx={{
          height: 24,
          fontSize: 12,
          color: "text.secondary",
          bgcolor: "background.paper",
          borderColor: "divider",
          opacity: open ? 1 : 0.6,
          "&:hover": { opacity: 1 },
        }}
      />
      {open && (
        <Paper
          elevation={4}
          sx={{
            mt: 0.5,
            p: 1,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 0.5,
            bgcolor: navy.raised,
            "& .MuiButton-root": { minHeight: 32, fontSize: 12, px: 1.25 },
          }}
        >
          <TextField
            type="date"
            size="small"
            value={day}
            onChange={(e) => e.target.value && setDay(e.target.value)}
            slotProps={{
              htmlInput: { "aria-label": "Simulated date", style: { fontSize: 12 } },
            }}
          />
          <Button size="small" variant="outlined" onClick={() => setDay(addDays(day, -1))}>
            −1 day
          </Button>
          <Button size="small" variant="outlined" onClick={() => setDay(addDays(day, 1))}>
            +1 day
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={() => setDay(firstNightOfChanukah(now.getFullYear()))}
          >
            First night of Chanukah
          </Button>
          <Button
            size="small"
            variant="outlined"
            disabled={!simulated}
            onClick={() => setDay(null)}
          >
            Today
          </Button>
          {eighthNight && (
            <Button size="small" variant="contained" onClick={replayFinale}>
              Replay finale
            </Button>
          )}
        </Paper>
      )}
    </Box>
  );
}
