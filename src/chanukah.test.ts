import { describe, expect, it } from "vitest";
import { getChanukahInfo, getLightingTime, formatTime } from "./chanukah";

// Tests run with TZ=UTC (see vite.config.ts); `civil(y, m, d)` is a local date.
const civil = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);

describe("getChanukahInfo", () => {
  it.each([
    // Chanukah 2026: first night is the evening of Fri 4 Dec
    [civil(2026, 12, 2), { type: "notChanukah", daysUntil: 2 }],
    [civil(2026, 12, 3), { type: "notChanukah", daysUntil: 1 }],
    [civil(2026, 12, 4), { type: "night", night: 1, kind: "friday" }],
    [civil(2026, 12, 5), { type: "night", night: 2, kind: "saturday" }],
    [civil(2026, 12, 6), { type: "night", night: 3, kind: "weekday" }],
    [civil(2026, 12, 10), { type: "night", night: 7, kind: "weekday" }],
    [civil(2026, 12, 11), { type: "night", night: 8, kind: "friday" }],
    [civil(2026, 12, 12), { type: "eighthDay" }],
    // After Chanukah: count to next year's (first night 24 Dec 2027)
    [civil(2026, 12, 13), { type: "notChanukah", daysUntil: 376 }],
    // Across the civil new year (Chanukah 2025 ended 22 Dec 2025)
    [civil(2026, 1, 1), { type: "notChanukah", daysUntil: 337 }],
    [civil(2025, 12, 22), { type: "eighthDay" }],
    [civil(2025, 12, 23), { type: "notChanukah", daysUntil: 346 }],
    // Chanukah 5785 crossed the civil new year: 8th night was 1 Jan 2025
    [civil(2024, 12, 31), { type: "night", night: 7, kind: "weekday" }],
    [civil(2025, 1, 1), { type: "night", night: 8, kind: "weekday" }],
    [civil(2025, 1, 2), { type: "eighthDay" }],
  ])("%s", (date, expected) => {
    expect(getChanukahInfo(date)).toEqual(expected);
  });

  it("ignores the time of day", () => {
    expect(getChanukahInfo(new Date(2026, 11, 4, 0, 1))).toEqual(
      getChanukahInfo(new Date(2026, 11, 4, 23, 59))
    );
  });
});

describe("getLightingTime", () => {
  /**
   * Expected values are copied from the Hebcal REST API ("Chanukah: N Candles"
   * items), fetched on 2026-12-02 with:
   * https://www.hebcal.com/hebcal/?v=1&cfg=json&maj=on&min=off&mod=off&nx=off&year=2026&month=12&ss=off&mf=off&c=on&geo=pos&m=0&s=off&latitude=…&longitude=…&tzid=…
   */
  const apiTimes = {
    London: {
      coords: { latitude: 51.5, longitude: -0.12, tzid: "Europe/London" },
      times: ["2026-12-04T15:35:00-00:00", "2026-12-05T16:50:00-00:00", "2026-12-06T16:26:00-00:00", "2026-12-07T16:26:00-00:00", "2026-12-08T16:26:00-00:00", "2026-12-09T16:26:00-00:00", "2026-12-10T16:26:00-00:00", "2026-12-11T15:33:00-00:00"],
    },
    "New York": {
      coords: { latitude: 40.7128, longitude: -74.006, tzid: "America/New_York" },
      times: ["2026-12-04T16:10:00-05:00", "2026-12-05T17:14:00-05:00", "2026-12-06T16:52:00-05:00", "2026-12-07T16:52:00-05:00", "2026-12-08T16:52:00-05:00", "2026-12-09T16:52:00-05:00", "2026-12-10T16:52:00-05:00", "2026-12-11T16:10:00-05:00"],
    },
    Jerusalem: {
      coords: { latitude: 31.778, longitude: 35.235, tzid: "Asia/Jerusalem" },
      times: ["2026-12-04T16:14:00+02:00", "2026-12-05T17:14:00+02:00", "2026-12-06T16:54:00+02:00", "2026-12-07T16:54:00+02:00", "2026-12-08T16:54:00+02:00", "2026-12-09T16:54:00+02:00", "2026-12-10T16:54:00+02:00", "2026-12-11T16:15:00+02:00"],
    },
    Sydney: {
      coords: { latitude: -33.8688, longitude: 151.2093, tzid: "Australia/Sydney" },
      times: ["2026-12-04T19:35:00+11:00", "2026-12-05T20:38:00+11:00", "2026-12-06T20:17:00+11:00", "2026-12-07T20:18:00+11:00", "2026-12-08T20:19:00+11:00", "2026-12-09T20:19:00+11:00", "2026-12-10T20:20:00+11:00", "2026-12-11T19:41:00+11:00"],
    },
    "Los Angeles": {
      coords: { latitude: 34.0522, longitude: -118.2437, tzid: "America/Los_Angeles" },
      times: ["2026-12-04T16:25:00-08:00", "2026-12-05T17:24:00-08:00", "2026-12-06T17:03:00-08:00", "2026-12-07T17:03:00-08:00", "2026-12-08T17:03:00-08:00", "2026-12-09T17:04:00-08:00", "2026-12-10T17:04:00-08:00", "2026-12-11T16:26:00-08:00"],
    },
  };

  const kinds = ["friday", "saturday", "weekday", "weekday", "weekday", "weekday", "weekday", "friday"];

  describe.each(Object.entries(apiTimes))("%s", (_, { coords, times }) => {
    it.each(times.map((t, i) => [i + 1, t] as const))(
      "night %i matches Hebcal API (%s)",
      (night, expected) => {
        const result = getLightingTime(civil(2026, 12, 3 + night), coords);
        expect(result).toEqual({
          night,
          kind: kinds[night - 1],
          time: new Date(expected),
        });
      }
    );
  });

  it("returns null when no candles are lit", () => {
    const coords = apiTimes.London.coords;
    expect(getLightingTime(civil(2026, 12, 2), coords)).toBeNull();
    expect(getLightingTime(civil(2026, 12, 12), coords)).toBeNull();
  });
});

describe("formatTime", () => {
  it("formats in the location's timezone", () => {
    const t = new Date("2026-12-06T16:52:00-05:00");
    expect(formatTime(t, "America/New_York")).toBe("4:52 PM");
    expect(formatTime(t, "Europe/London")).toBe("9:52 PM");
  });
});
