import React, { useState } from "react";
import "./DevDatePanel.css";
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
    <div
      className={`DevDate${simulated ? " DevDate--simulated" : ""}`}
      data-testid="dev-date-panel"
    >
      <button
        type="button"
        className="DevDate__chip"
        aria-expanded={open}
        title={simulated ? "Simulated date (dev only)" : "Date (dev only)"}
        onClick={() => setOpen((o) => !o)}
      >
        {simulated && <span className="DevDate__badge">SIM</span>}
        {readout(now)}
      </button>
      {open && (
        <div className="DevDate__controls">
          <input
            type="date"
            aria-label="Simulated date"
            value={day}
            onChange={(e) => e.target.value && setDay(e.target.value)}
          />
          <button type="button" onClick={() => setDay(addDays(day, -1))}>
            −1 day
          </button>
          <button type="button" onClick={() => setDay(addDays(day, 1))}>
            +1 day
          </button>
          <button
            type="button"
            onClick={() => setDay(firstNightOfChanukah(now.getFullYear()))}
          >
            First night of Chanukah
          </button>
          <button type="button" disabled={!simulated} onClick={() => setDay(null)}>
            Today
          </button>
          {eighthNight && (
            <button type="button" onClick={replayFinale}>
              Replay finale
            </button>
          )}
        </div>
      )}
    </div>
  );
}
