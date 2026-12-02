/**
 * Pure Chanukah calendar logic, computed locally with @hebcal/core (no network).
 *
 * "Civil date" below means the local calendar date of the `Date` passed in
 * (its getFullYear/getMonth/getDate), and "tonight" means the evening of that
 * civil date.
 */
import {
  HDate,
  HebrewCalendar,
  Location,
  TimedChanukahEvent,
  months,
} from "@hebcal/core";

/** Which kind of evening it is, which changes when/how one lights */
export type NightKind = "weekday" | "friday" | "saturday";

export type ChanukahInfo =
  /** Tonight one lights `night` candles (1–8) */
  | { type: "night"; night: number; kind: NightKind }
  /** It's the 8th day: Chanukah ends tonight and no candles are lit */
  | { type: "eighthDay" }
  /** Not Chanukah: the first night is `daysUntil` evenings away (>= 1) */
  | { type: "notChanukah"; daysUntil: number };

export interface LightingCoordinates {
  latitude: number;
  longitude: number;
  /** IANA timezone of the location, e.g. "Europe/London" */
  tzid: string;
}

export interface LightingTime {
  night: number;
  kind: NightKind;
  /**
   * - weekday: when to light (Hebcal's Chanukah time, nightfall)
   * - friday: Shabbat candle-lighting time; light the Chanukah candles before it
   * - saturday: when Shabbat ends; light the Chanukah candles after it
   *
   * `null` if it can't be computed (e.g. polar regions with no nightfall).
   */
  time: Date | null;
}

const toHDate = (date: Date) => new HDate(date);

/** 1–8 if `hd` is a day of Chanukah (25 Kislev onwards), otherwise null */
function chanukahDay(hd: HDate): number | null {
  const firstDay = new HDate(25, months.KISLEV, hd.getFullYear());
  const day = hd.abs() - firstDay.abs() + 1;
  return day >= 1 && day <= 8 ? day : null;
}

function nightKind(date: Date): NightKind {
  switch (date.getDay()) {
    case 5:
      return "friday";
    case 6:
      return "saturday";
    default:
      return "weekday";
  }
}

/** Midday on the civil date, to keep date arithmetic clear of DST edges */
const civilNoon = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getChanukahInfo(date: Date): ChanukahInfo {
  const today = toHDate(civilNoon(date));

  // The Hebrew day that starts this evening decides which candle is lit tonight
  const tonightsNight = chanukahDay(today.next());
  if (tonightsNight !== null) {
    return { type: "night", night: tonightsNight, kind: nightKind(date) };
  }

  if (chanukahDay(today) === 8) {
    return { type: "eighthDay" };
  }

  // Next first night is the evening of 24 Kislev, this Hebrew year or next
  let firstEve = new HDate(24, months.KISLEV, today.getFullYear());
  if (firstEve.abs() < today.abs()) {
    firstEve = new HDate(24, months.KISLEV, today.getFullYear() + 1);
  }
  const daysUntil = Math.round(
    (civilNoon(firstEve.greg()).getTime() - civilNoon(date).getTime()) /
      MS_PER_DAY
  );
  return { type: "notChanukah", daysUntil };
}

/**
 * Tonight's lighting time at a location, or null if no candles are lit tonight.
 * Uses the same options as the Hebcal REST API call this replaced
 * (`c=on&m=0`: 18 min candle lighting, havdalah at tzeit 8.5°).
 */
export function getLightingTime(
  date: Date,
  { latitude, longitude, tzid }: LightingCoordinates
): LightingTime | null {
  const info = getChanukahInfo(date);
  if (info.type !== "night") return null;

  const day = civilNoon(date);
  // Like the REST API, treat locations on Israel time as being in Israel
  // (this shifts Israeli candle-lighting times slightly)
  const il = tzid === "Asia/Jerusalem";
  const location = new Location(latitude, longitude, il, tzid);
  const events = HebrewCalendar.calendar({
    start: day,
    end: day,
    location,
    il,
    candlelighting: true,
    havdalahMins: 0,
    noMinorFast: true,
    noModern: true,
    noRoshChodesh: true,
    noSpecialShabbat: true,
  });

  const timed = events.find(
    (ev): ev is TimedChanukahEvent =>
      ev instanceof TimedChanukahEvent && ev.eventTime instanceof Date
  );

  return {
    night: info.night,
    kind: info.kind,
    time: timed ? timed.eventTime : null,
  };
}

/** e.g. "4:26 PM", shown in the location's own timezone */
export function formatTime(time: Date, tzid: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: tzid,
  }).format(time);
}
