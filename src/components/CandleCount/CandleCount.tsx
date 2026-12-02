import React, { FC, useMemo } from "react";
import styled from "styled-components";
import {
  ChanukahInfo,
  formatTime,
  getLightingTime,
  NightKind,
} from "../../chanukah";
import { pluralise } from "../../helpers";
import type { LocationInfo, LocationState } from "../../location/types";
import { GrantLocationButton, GoToMyZmanimButton } from "./Button";

const Text = styled.h3`
  margin: 0.5em 0;
`;

interface CandleCountProps {
  today: Date;
  info: ChanukahInfo;
  location: LocationState;
  requestLocation: VoidFunction;
}

/** Everything here except the lighting time works without a location */
export const CandleCount: FC<CandleCountProps> = ({
  today,
  info,
  location,
  requestLocation,
}) => {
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
          <LightingTimeInfo
            today={today}
            location={location}
            requestLocation={requestLocation}
          />
        </>
      );
  }
};

const whenToLight: Record<NightKind, string | null> = {
  weekday: null,
  friday: "It's Friday, so light them before the Shabbat candles",
  saturday: "It's Motzei Shabbat, so light them after Shabbat ends",
};

const LightingTimeInfo: FC<{
  today: Date;
  location: LocationState;
  requestLocation: VoidFunction;
}> = ({ today, location, requestLocation }) => {
  switch (location.status) {
    case "idle":
      return (
        <GrantLocationButton onClick={requestLocation}>
          Use your location to get candle lighting times
        </GrantLocationButton>
      );

    case "locating":
      return <Text>Finding your location...</Text>;

    case "failed":
      return location.reason === "denied" ? (
        <Text>
          Location access wasn't granted. Allow it in your browser's site
          settings to see tonight's lighting time.
        </Text>
      ) : (
        <Text>
          Couldn't get your location right now. Please try again later.
        </Text>
      );

    case "located":
      return <LocatedTime today={today} location={location.location} />;
  }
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

  const time = formatTime(lighting.time, location.tzid);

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
