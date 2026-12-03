import React, { FC, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import {
  ChanukahInfo,
  formatTime,
  getLightingTime,
  NightKind,
} from "../../chanukah";
import type {
  LocationFailure,
  LocationInfo,
  LocationSource,
} from "../../location/types";
import type { UseLocation } from "../../location/useLocation";
import { m3 } from "../../theme";
import { MyLocationIcon, OpenInNewIcon, SearchIcon } from "../icons";
import { LocationPicker } from "./LocationPicker";

const numberWords = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];

/** "One candle tonight", "Three candles tonight" */
export const candlesTonight = (night: number) =>
  `${numberWords[night] ?? night} candle${night === 1 ? "" : "s"} tonight`;

/** The hero line under the menorah */
const Headline: FC<{ children: ReactNode }> = ({ children }) => (
  <Typography
    variant="headlineLarge"
    component="h1"
    sx={(t) => ({
      m: 0,
      textWrap: "balance",
      [t.breakpoints.up("sm")]: t.typography.displaySmall,
    })}
  >
    {children}
  </Typography>
);

/** One supporting line under the headline */
const Supporting: FC<{ children: ReactNode }> = ({ children }) => (
  <Typography variant="bodyLarge" sx={{ mt: 1, color: "text.secondary", textWrap: "balance" }}>
    {children}
  </Typography>
);

/** A line of explanation on the card */
const Note: FC<{ children: ReactNode; role?: string; emphasis?: boolean }> = ({
  children,
  role,
  emphasis,
}) => (
  <Typography
    variant="bodyMedium"
    role={role}
    sx={{
      mx: "auto",
      mt: emphasis ? 1.5 : 0.5,
      mb: emphasis ? 1 : 0,
      maxWidth: "40em",
      textWrap: "pretty",
      // Longer guidance reads better ranged left
      textAlign: emphasis ? "left" : undefined,
      color: emphasis ? "text.primary" : "text.secondary",
    }}
  >
    {children}
  </Typography>
);

/** The lighting time and where it's for: an M3 filled card */
const LocationCard: FC<{ children: ReactNode }> = ({ children }) => (
  <Paper
    sx={{
      maxWidth: 520,
      mx: "auto",
      mt: 3,
      px: { xs: 2, sm: 3 },
      pt: 2.5,
      pb: 1.5,
      bgcolor: m3.surfaceContainerHigh,
      borderRadius: "24px",
    }}
  >
    {children}
  </Paper>
);

/** A row of buttons, wrapping on narrow screens (hidden while picking a city) */
const Actions: FC<{ children: ReactNode; hidden?: boolean }> = ({
  children,
  hidden,
}) =>
  hidden ? null : (
    <Stack
      direction="row"
      useFlexGap
      sx={{
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: 0.5,
        rowGap: 0.5,
        mt: 1.5,
      }}
    >
      {children}
    </Stack>
  );

interface CandleCountProps {
  today: Date;
  info: ChanukahInfo;
  location: UseLocation;
}

/** Everything here except the lighting time works without a location */
export const CandleCount: FC<CandleCountProps> = (props) => (
  <Box component="header" sx={{ px: 2, mt: 1, mb: { xs: 6, sm: 8 } }}>
    <CandleCountLines {...props} />
  </Box>
);

const firstNightDate = (today: Date, daysUntil: number) => {
  const date = new Date(today);
  date.setDate(date.getDate() + daysUntil);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
};

const CandleCountLines: FC<CandleCountProps> = ({ today, info, location }) => {
  switch (info.type) {
    case "notChanukah":
      return (
        <>
          <Headline>
            {info.daysUntil === 1
              ? "Chanukah starts tomorrow night"
              : `Chanukah starts in ${info.daysUntil} days`}
          </Headline>
          <Supporting>
            The first candle is lit on {firstNightDate(today, info.daysUntil)}.
          </Supporting>
        </>
      );

    case "eighthDay":
      return (
        <>
          <Headline>No candles tonight</Headline>
          <Supporting>
            It's the last day of Chanukah. Chag{"\u00a0"}sameach, and see you next year.
          </Supporting>
        </>
      );

    case "night": {
      const rule = whenToLight(info.kind, info.night);
      return (
        <>
          <Headline>{candlesTonight(info.night)}</Headline>
          {rule && <Supporting>{rule}</Supporting>}
          <LightingTimeInfo today={today} location={location} />
        </>
      );
    }
  }
};

/** When to light, if it isn't simply tonight's lighting time */
const whenToLight = (kind: NightKind, night: number): string | null => {
  switch (kind) {
    case "weekday":
      return null;
    case "friday":
      return `Light ${night === 1 ? "it" : "them"} before the Shabbat candles`;
    case "saturday":
      return "Light after Shabbat ends";
  }
};

const sourceNote: Record<LocationSource, string> = {
  timezone: "Based on your time zone, so it's approximate.",
  ip: "Based on your internet connection.",
  browser: "Using your device's location.",
  manual: "Your chosen city.",
};

const LightingTimeInfo: FC<{ today: Date; location: UseLocation }> = ({
  today,
  location: { state, requestBrowserLocation, setLocation, resetLocation },
}) => {
  // While picking, the city field replaces the buttons; afterwards focus
  // goes back to "Choose a city"
  const [picking, setPicking] = useState(false);
  const wasPicking = useRef(false);
  const chooseRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!picking && wasPicking.current) chooseRef.current?.focus();
    wasPicking.current = picking;
  }, [picking]);
  const { location, browser } = state;

  const picker = picking && (
    <LocationPicker
      onPick={(picked) => {
        setLocation(picked);
        setPicking(false);
      }}
      onCancel={() => setPicking(false)}
    />
  );

  const browserMessage =
    browser.status === "locating" ? (
      <Note role="status">Finding your location…</Note>
    ) : browser.status === "failed" ? (
      <BrowserFailure reason={browser.reason} fallback={location} />
    ) : null;

  const chooseCity = (
    <Button ref={chooseRef} startIcon={<SearchIcon />} onClick={() => setPicking(true)}>
      Choose a city
    </Button>
  );

  if (!location) {
    return (
      <LocationCard>
        <Typography variant="titleMedium" component="h2">
          Where are you lighting?
        </Typography>
        <Note>We'll show tonight's lighting time.</Note>
        <Actions hidden={picking}>
          <Button
            variant="contained"
            startIcon={<MyLocationIcon />}
            onClick={requestBrowserLocation}
            disabled={browser.status === "locating"}
          >
            Use my location
          </Button>
          {chooseCity}
        </Actions>
        {browserMessage}
        {picker}
      </LocationCard>
    );
  }

  const isSaved = location.source === "manual" || location.source === "browser";

  return (
    <>
      <LocationCard>
        <LocatedTime today={today} location={location} />
        <Note>{sourceNote[location.source]}</Note>
        <Actions hidden={picking}>
          {location.source !== "browser" && browser.status !== "locating" && (
            <Button startIcon={<MyLocationIcon />} onClick={requestBrowserLocation}>
              Use my location
            </Button>
          )}
          {chooseCity}
          {isSaved && (
            <Button onClick={resetLocation} aria-label="Reset to automatic location">
              Reset
            </Button>
          )}
        </Actions>
        {browserMessage}
        {picker}
      </LocationCard>
      <MyZmanim today={today} location={location} />
    </>
  );
};

const BrowserFailure: FC<{
  reason: LocationFailure;
  fallback: LocationInfo | null;
}> = ({ reason, fallback }) => {
  const keeping = fallback?.label ? ` We'll keep showing ${fallback.label}.` : "";
  if (reason === "denied") {
    return (
      <Note role="alert" emphasis>
        Location is blocked for this site.{keeping} To allow it: on iPhone, go
        to Settings › Privacy & Security › Location Services › Safari Websites;
        on Android Chrome, tap the icon left of the address bar › Permissions ›
        Location. Then try again, or just choose a city.
      </Note>
    );
  }
  return (
    <Note role="alert" emphasis>
      {reason === "timeout"
        ? "Finding your location took too long."
        : "Couldn't get your location just now."}
      {keeping || " Try again, or choose a city."}
    </Note>
  );
};

const timeLabel: Record<NightKind, string> = {
  weekday: "Light at",
  friday: "Shabbat candles at",
  saturday: "Shabbat ends at",
};

/** "Light at 4:26 PM in London", with the time in brass */
const LocatedTime: FC<{ today: Date; location: LocationInfo }> = ({
  today,
  location,
}) => {
  const lighting = useMemo(
    () => getLightingTime(today, location),
    [today, location]
  );
  if (!lighting) return null;

  const place = location.label ?? "your location";

  if (!lighting.time) {
    return (
      <Typography variant="titleMedium" component="p">
        Couldn't work out tonight's lighting time for {place}.
      </Typography>
    );
  }

  // A time zone only tells us roughly where someone is
  const about = location.source === "timezone" ? "about " : "";
  // Keep "4:26 PM" on one line
  const time = formatTime(lighting.time, location.tzid).replace(/\s/g, "\u00a0");

  return (
    <Typography
      variant="titleLarge"
      component="p"
      data-lighting-time=""
      sx={{ textWrap: "balance" }}
    >
      {timeLabel[lighting.kind]} {about}
      <Box component="span" sx={{ color: "primary.main", fontWeight: 500 }}>
        {time}
      </Box>{" "}
      in{"\u00a0"}
      {place}
    </Typography>
  );
};

/** Friday only: a quiet link to the full Shabbat times */
const MyZmanim: FC<{ today: Date; location: LocationInfo }> = ({ today, location }) => {
  const lighting = useMemo(
    () => getLightingTime(today, location),
    [today, location]
  );
  if (lighting?.kind !== "friday") return null;

  return (
    <form
      target="_blank"
      rel="noopener" // This is correct, even if TS complains
      method="POST"
      action={`https://www.myzmanim.com/search.aspx?q=${location.latitude}%2c${location.longitude}`}
    >
      <Button
        type="submit"
        size="small"
        endIcon={<OpenInNewIcon />}
        sx={{ mt: 1.5, color: "text.secondary" }}
      >
        See all Shabbat times on MyZmanim
      </Button>
    </form>
  );
};
