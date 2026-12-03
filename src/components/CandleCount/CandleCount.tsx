import React, { FC, ReactNode, useMemo, useState } from "react";
import { Box, ButtonBase } from "@mui/material";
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
import { OpenInNewIcon } from "../icons";
import { InlineButton } from "../InlineButton";
import { LocationPicker } from "./LocationPicker";

const numberWords = ["", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const capitalise = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Tonight, in one sentence: the hero under the menorah */
const Headline: FC<{ children: ReactNode }> = ({ children }) => (
  <Box
    component="h1"
    sx={{
      m: 0,
      mt: 3,
      fontSize: { xs: "var(--type-hero)", sm: "var(--type-hero-wide)" },
      fontWeight: 500,
      lineHeight: 1.05,
      letterSpacing: "-0.01em",
      color: "primary.light",
      textWrap: "balance",
    }}
  >
    {children}
  </Box>
);

/** What to do and when: the line under the headline */
const Lead: FC<{ children: ReactNode }> = ({ children }) => (
  <Box
    component="p"
    sx={{
      mx: "auto",
      mt: 1.5,
      mb: 0,
      maxWidth: "24em",
      fontSize: { xs: "var(--type-lead)", sm: "var(--type-lead-wide)" },
      lineHeight: 1.35,
      textWrap: "balance",
    }}
  >
    {children}
  </Box>
);

/** A quiet line: where the time is for, and how we know */
const Note: FC<{ children: ReactNode; role?: string; emphasis?: boolean }> = ({
  children,
  role,
  emphasis,
}) => (
  <Box
    component="p"
    role={role}
    sx={{
      mx: "auto",
      mt: 1,
      mb: 0,
      maxWidth: "30em",
      fontSize: "var(--type-caption)",
      lineHeight: 1.5,
      color: emphasis ? "text.primary" : "text.secondary",
      textWrap: "pretty",
    }}
  >
    {children}
  </Box>
);

/** "4:26 pm", in brass, never split across lines */
const Time: FC<{ children: string }> = ({ children }) => (
  <Box
    component="span"
    sx={{
      color: "primary.main",
      whiteSpace: "nowrap",
      fontVariantNumeric: "lining-nums tabular-nums",
    }}
  >
    {children}
  </Box>
);

interface CandleCountProps {
  today: Date;
  info: ChanukahInfo;
  location: UseLocation;
}

/** Everything here except the lighting time works without a location */
export const CandleCount: FC<CandleCountProps> = (props) => (
  <Box sx={{ px: 3 }}>
    <Tonight {...props} />
  </Box>
);

/** "Friday 4 December" */
const formatDay = (date: Date) =>
  date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);

const Tonight: FC<CandleCountProps> = ({ today, info, location }) => {
  switch (info.type) {
    case "notChanukah": {
      const firstNight = formatDay(addDays(today, info.daysUntil)).split(" ");
      return (
        <>
          <Headline>
            {info.daysUntil === 1
              ? "Chanukah starts tomorrow night"
              : `Chanukah starts in ${info.daysUntil} days`}
          </Headline>
          <Lead>
            Light the first candle on {firstNight[0]} evening,{" "}
            {firstNight.slice(1).join(" ")}
          </Lead>
        </>
      );
    }

    case "eighthDay":
      return (
        <>
          <Headline>Chanukah ends tonight</Headline>
          <Lead>No candles are lit tonight. Chag sameach, and see you next year.</Lead>
        </>
      );

    case "night": {
      const count = numberWords[info.night];
      return (
        <>
          <Headline>
            {capitalise(count)} candle{info.night === 1 ? "" : "s"} tonight
          </Headline>
          <LightingTimeInfo
            today={today}
            location={location}
            kind={info.kind}
            pronoun={info.night === 1 ? "it" : "them"}
          />
        </>
      );
    }
  }
};

/** When to light, without the time */
const whenToLight = (kind: NightKind, pronoun: string) =>
  ({
    weekday: `Light ${pronoun} this evening`,
    friday: `Light ${pronoun} before the Shabbat candles`,
    saturday: `Light ${pronoun} after Shabbat ends`,
  })[kind];

/** How we know where you are; nothing to say for a city you chose */
const sourceNote: Record<LocationSource, string> = {
  timezone: "Approximate, from your time zone.",
  ip: "Found from your internet connection.",
  browser: "From your device's location.",
  manual: "",
};

const LightingTimeInfo: FC<{
  today: Date;
  location: UseLocation;
  kind: NightKind;
  pronoun: string;
}> = ({
  today,
  kind,
  pronoun,
  location: { state, requestBrowserLocation, setLocation, resetLocation },
}) => {
  const [changing, setChanging] = useState(false);
  const { location, browser } = state;
  const locating = browser.status === "locating";

  const browserMessage = locating ? (
    <Note role="status">Finding your location…</Note>
  ) : browser.status === "failed" ? (
    <BrowserFailure reason={browser.reason} fallback={location} />
  ) : null;

  if (!location) {
    return (
      <>
        <Lead>{whenToLight(kind, pronoun)}</Lead>
        <Note>
          For tonight's time,{" "}
          <InlineButton onClick={requestBrowserLocation} disabled={locating}>
            use my location
          </InlineButton>{" "}
          or{" "}
          <InlineButton onClick={() => setChanging((c) => !c)} expanded={changing}>
            choose a city
          </InlineButton>
          .
        </Note>
        {browserMessage}
        {changing && (
          <LocationPicker
            onPick={(picked) => {
              setLocation(picked);
              setChanging(false);
            }}
            onCancel={() => setChanging(false)}
          />
        )}
      </>
    );
  }

  const isSaved = location.source === "manual" || location.source === "browser";

  return (
    <>
      <LocatedTime today={today} location={location} kind={kind} pronoun={pronoun} />
      <Note>
        {sourceNote[location.source]}{" "}
        <InlineButton onClick={() => setChanging((c) => !c)} expanded={changing}>
          Change place
        </InlineButton>
      </Note>
      {changing && (
        <LocationPicker
          onPick={(picked) => {
            setLocation(picked);
            setChanging(false);
          }}
          onCancel={() => setChanging(false)}
          onUseMyLocation={
            location.source !== "browser" && !locating
              ? () => {
                  requestBrowserLocation();
                  setChanging(false);
                }
              : undefined
          }
          onReset={
            isSaved
              ? () => {
                  resetLocation();
                  setChanging(false);
                }
              : undefined
          }
        />
      )}
      {browserMessage}
      {kind === "friday" && <MyZmanimLink location={location} />}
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
        Location. Then try again, or choose a city.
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

const LocatedTime: FC<{
  today: Date;
  location: LocationInfo;
  kind: NightKind;
  pronoun: string;
}> = ({ today, location, kind, pronoun }) => {
  const lighting = useMemo(
    () => getLightingTime(today, location),
    [today, location]
  );
  const place = location.label ?? "your location";

  if (!lighting?.time) {
    return (
      <>
        <Lead>{whenToLight(kind, pronoun)}</Lead>
        <Note>Couldn't work out tonight's time for {place}.</Note>
      </>
    );
  }

  // A time zone only tells us roughly where someone is
  const about = location.source === "timezone" ? "about " : "";
  // "4:26 pm", kept on one line
  const time = (
    <>
      {about}
      <Time>
        {formatTime(lighting.time, location.tzid).toLowerCase().replace(/\s/g, "\u00a0")}
      </Time>
    </>
  );

  switch (lighting.kind) {
    case "weekday":
      return (
        <Lead>
          Light {pronoun} at {time} in {place}
        </Lead>
      );
    case "friday":
      return (
        <Lead>
          Light {pronoun} before the Shabbat candles, which are at {time} in {place}
        </Lead>
      );
    case "saturday":
      return (
        <Lead>
          Light {pronoun} after Shabbat ends, at {time} in {place}
        </Lead>
      );
  }
};

/** For the curious: every Shabbat time, on MyZmanim */
const MyZmanimLink: FC<{ location: LocationInfo }> = ({ location }) => (
  <Box
    component="form"
    target="_blank"
    {...{ rel: "noopener" }}
    method="POST"
    action={`https://www.myzmanim.com/search.aspx?q=${location.latitude}%2c${location.longitude}`}
    sx={{ fontSize: "var(--type-caption)", color: "text.secondary", mt: -0.5 }}
  >
    <ButtonBase
      type="submit"
      sx={{
        minHeight: 44,
        gap: 0.25,
        font: "inherit",
        color: "inherit",
        textDecoration: "underline",
        textDecorationColor: "var(--hairline)",
        textUnderlineOffset: 3,
        "&:hover": { color: "text.primary", textDecorationColor: "currentColor" },
      }}
    >
      All Shabbat times on MyZmanim
      <OpenInNewIcon sx={{ fontSize: 16 }} />
      <Box component="span" sx={visuallyHiddenSx}>
        (opens in a new tab)
      </Box>
    </ButtonBase>
  </Box>
);

const visuallyHiddenSx = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
} as const;
