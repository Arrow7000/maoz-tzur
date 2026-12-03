import React, { FC, useMemo, useState } from "react";
import styled from "styled-components";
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
import { GrantLocationButton, GoToMyZmanimButton, LinkButton } from "./Button";
import { LocationPicker } from "./LocationPicker";

const Text = styled.h3`
  margin: 0.5em 0;
  font-size: var(--type-lead);
  font-weight: 600;
  line-height: 1.4;
`;

interface CandleCountProps {
  today: Date;
  info: ChanukahInfo;
  location: UseLocation;
}

/** Everything here except the lighting time works without a location */
export const CandleCount: FC<CandleCountProps> = ({ today, info, location }) => {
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

const Note = styled.p`
  margin: 0.25em auto;
  font-size: var(--type-small);
  line-height: 1.5;
  color: var(--mui-palette-text-secondary);
  max-width: 34em;
  text-align: center;
`;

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
      <>
        <Note>Where are you lighting? We'll show tonight's time.</Note>
        <div>
          <GrantLocationButton
            onClick={requestBrowserLocation}
            disabled={browser.status === "locating"}
          >
            Use my location
          </GrantLocationButton>
          <GrantLocationButton onClick={() => setPicking(true)}>
            Choose a city
          </GrantLocationButton>
        </div>
        {browserMessage}
        {picker}
      </>
    );
  }

  const isSaved = location.source === "manual" || location.source === "browser";

  return (
    <>
      <LocatedTime today={today} location={location} />
      <Note>{sourceNote[location.source]}</Note>
      <Note>
        {location.source !== "browser" && browser.status !== "locating" && (
          <>
            <LinkButton type="button" onClick={requestBrowserLocation}>
              {location.label
                ? `Not in ${shortPlace(location.label)}? Use my location`
                : "Use my location"}
            </LinkButton>
            {" · "}
          </>
        )}
        <LinkButton type="button" onClick={() => setPicking((open) => !open)}>
          Choose a city
        </LinkButton>
        {isSaved && (
          <>
            {" · "}
            <LinkButton type="button" onClick={resetLocation}>
              Reset to automatic
            </LinkButton>
          </>
        )}
      </Note>
      {browserMessage}
      {picker}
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
      <Note role="alert">
        Location is blocked for this site.{keeping} To allow it: on iPhone, go
        to Settings › Privacy & Security › Location Services › Safari Websites;
        on Android Chrome, tap the icon left of the address bar › Permissions ›
        Location. Then try again, or just choose a city.
      </Note>
    );
  }
  return (
    <Note role="alert">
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
    formatTime(lighting.time, location.tzid);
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
            <GoToMyZmanimButton type="submit">
              See all Shabbat times on MyZmanim ↗
            </GoToMyZmanimButton>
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
