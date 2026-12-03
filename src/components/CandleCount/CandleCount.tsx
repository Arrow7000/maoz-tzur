import React, { FC, ReactNode, useMemo, useState } from "react";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import {
  ChanukahInfo,
  formatTime,
  getLightingTime,
  NightKind,
} from "../../chanukah";
import { pluralise } from "../../helpers";
import type {
  LocationFailure,
  LocationInfo,
  LocationSource,
} from "../../location/types";
import type { UseLocation } from "../../location/useLocation";
import { MyLocationIcon, OpenInNewIcon, SearchIcon } from "../icons";
import { LocationPicker } from "./LocationPicker";

/** One of the main lines: the candle count, when to light, the time */
const Text: FC<{ children: ReactNode }> = ({ children }) => (
  <Typography variant="h3" sx={{ my: 1 }}>
    {children}
  </Typography>
);

/** A smaller line of explanation */
const Note: FC<{ children: ReactNode; role?: string; emphasis?: boolean }> = ({
  children,
  role,
  emphasis,
}) => (
  <Typography
    variant="body2"
    role={role}
    sx={{
      mx: "auto",
      mt: 1,
      maxWidth: "34em",
      color: emphasis ? "text.primary" : "text.secondary",
    }}
  >
    {children}
  </Typography>
);

/** The lighting time and where it's for, on a tonal card */
const LocationCard: FC<{ children: ReactNode }> = ({ children }) => (
  <Paper
    elevation={0}
    sx={{ maxWidth: 480, mx: "auto", mt: 2, p: 2.5, "& > :first-child": { mt: 0 } }}
  >
    {children}
  </Paper>
);

/** A row of buttons that wraps on narrow screens */
const Actions: FC<{ children: ReactNode; fill?: boolean }> = ({
  children,
  fill,
}) => (
  <Stack
    direction="row"
    useFlexGap
    sx={{
      flexWrap: "wrap",
      justifyContent: "center",
      gap: fill ? 1 : 0.5,
      mt: 2,
      // Primary choices share the width (stacked on a phone)
      "& > *": fill ? { flex: "1 1 12em" } : undefined,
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
  <Box sx={{ px: 2, mb: 6 }}>
    <CandleCountLines {...props} />
  </Box>
);

const CandleCountLines: FC<CandleCountProps> = ({ today, info, location }) => {
  switch (info.type) {
    case "notChanukah":
      return (
        <Text>
          🕎 It is {info.daysUntil} day{pluralise(info.daysUntil)} until the
          first night of Chanukah! 🍩
        </Text>
      );

    case "eighthDay":
      return (
        <>
          <Text>
            It's the 8th day of Chanukah which means no candles are lit tonight
            😢
          </Text>
          <Text>We hope to see you next year! 👋</Text>
        </>
      );

    case "night":
      return (
        <>
          <Text>
            Tonight one lights {info.night} candle{pluralise(info.night)} 🕎
          </Text>
          {whenToLight[info.kind] && <Text>{whenToLight[info.kind]}</Text>}
          <LightingTimeInfo today={today} location={location} />
        </>
      );
  }
};

const whenToLight: Record<NightKind, string | null> = {
  weekday: null,
  friday: "It's Friday, so light them before the Shabbat candles",
  saturday: "It's Motzei Shabbat, so light them after Shabbat ends",
};

const sourceNote: Record<LocationSource, string> = {
  timezone: "Based on your time zone, so it's approximate.",
  ip: "Based on your internet connection.",
  browser: "Using your device's location.",
  manual: "Your chosen city.",
};

/** "Austin, TX" → "Austin" */
const shortPlace = (label: string) => label.split(",")[0];

const LightingTimeInfo: FC<{ today: Date; location: UseLocation }> = ({
  today,
  location: { state, requestBrowserLocation, setLocation, resetLocation },
}) => {
  const [picking, setPicking] = useState(false);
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

  if (!location) {
    return (
      <LocationCard>
        <Note emphasis>Where are you lighting? We'll show tonight's time.</Note>
        <Actions fill>
          <Button
            variant="contained"
            startIcon={<MyLocationIcon />}
            onClick={requestBrowserLocation}
            disabled={browser.status === "locating"}
          >
            Use my location
          </Button>
          <Button
            variant="outlined"
            startIcon={<SearchIcon />}
            onClick={() => setPicking(true)}
          >
            Choose a city
          </Button>
        </Actions>
        {browserMessage}
        {picker}
      </LocationCard>
    );
  }

  const isSaved = location.source === "manual" || location.source === "browser";

  return (
    <LocationCard>
      <LocatedTime today={today} location={location} />
      <Note>{sourceNote[location.source]}</Note>
      <Actions>
        {location.source !== "browser" && browser.status !== "locating" && (
          <Button startIcon={<MyLocationIcon />} onClick={requestBrowserLocation}>
            {location.label
              ? `Not in ${shortPlace(location.label)}? Use my location`
              : "Use my location"}
          </Button>
        )}
        <Button
          startIcon={<SearchIcon />}
          onClick={() => setPicking((open) => !open)}
          aria-expanded={picking}
        >
          Choose a city
        </Button>
        {isSaved && <Button onClick={resetLocation}>Reset to automatic</Button>}
      </Actions>
      {browserMessage}
      {picker}
    </LocationCard>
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
    return <Text>Couldn't work out tonight's lighting time for {place}.</Text>;
  }

  // A time zone only tells us roughly where someone is
  const time =
    (location.source === "timezone" ? "about " : "") +
    // Keep "4:26 PM" on one line
    formatTime(lighting.time, location.tzid).replace(/\s/g, "\u00a0");
  switch (lighting.kind) {
    case "weekday":
      return (
        <Text>
          In {place} one lights at {time} tonight
        </Text>
      );

    case "friday":
      return (
        <>
          <Text>
            Shabbat candles in {place} are at {time}
          </Text>
          <form
            target="_blank"
            rel="noopener" // This is correct, even if TS complains
            method="POST"
            action={`https://www.myzmanim.com/search.aspx?q=${location.latitude}%2c${location.longitude}`}
          >
            <Button
              type="submit"
              variant="outlined"
              endIcon={<OpenInNewIcon />}
              sx={{ mt: 1 }}
            >
              See all Shabbat times on MyZmanim
            </Button>
          </form>
        </>
      );

    case "saturday":
      return (
        <Text>
          Shabbat ends in {place} at {time}
        </Text>
      );
  }
};
