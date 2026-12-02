import axios, { AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getTodayChanukahEvent } from "./CandleCountHelpers";

vi.mock("axios", () => ({ default: { get: vi.fn() } }));

const hebcalItems: HebCalItem[] = [
  {
    category: "candles",
    hebrew: "הדלקת נרות",
    title: "Candle lighting: 3:43pm",
    date: "2018-11-23T15:43:00-00:00",
  },
  {
    category: "holiday",
    subcat: "major",
    hebrew: "חנוכה: א׳ נר",
    title: "Chanukah: 1 Candle: 4:44pm",
    date: "2018-12-02T16:44:00-00:00",
  },
  {
    category: "holiday",
    subcat: "major",
    hebrew: "חנוכה: ב׳ נרות",
    title: "Chanukah: 2 Candles: 4:43pm",
    date: "2018-12-03T16:43:00-00:00",
  },
  {
    category: "holiday",
    subcat: "major",
    hebrew: "חנוכה: ג׳ נרות",
    title: "Chanukah: 3 Candles: 4:43pm",
    date: "2018-12-04T16:43:00-00:00",
  },
  {
    category: "holiday",
    subcat: "major",
    hebrew: "חנוכה: יום ח׳",
    title: "Chanukah: 8th Day",
    date: "2018-12-10",
  },
];

const geocodingResponse: GeocodingApiResponse = {
  status: "OK",
  results: [
    {
      address_components: [],
      formatted_address: "Chicago, IL, USA",
      place_id: "abc",
      types: ["locality", "political"],
    },
  ],
};

const coords = { latitude: 41.88, longitude: -87.63 } as GeolocationCoordinates;

beforeEach(() => {
  vi.mocked(axios.get).mockImplementation(
    async (url: string) =>
      ({
        data: url.includes("hebcal.com")
          ? { items: hebcalItems }
          : geocodingResponse,
      }) as AxiosResponse
  );
});

describe("getTodayChanukahEvent", () => {
  it("counts down the days when it's not Chanukah", async () => {
    const result = await getTodayChanukahEvent(
      new Date("2018-11-17T12:00:00Z"),
      coords,
      "America/Chicago"
    );
    expect(result).toEqual({ label: "NotChanukah", daysUntilChanukah: 15 });
  });

  it.each([
    ["2018-12-02T12:00:00Z", 1, "2018-12-02T16:44:00Z"],
    ["2018-12-04T12:00:00Z", 3, "2018-12-04T16:43:00Z"],
  ])("returns the candle count and time on %s", async (today, count, time) => {
    const result = await getTodayChanukahEvent(
      new Date(today),
      coords,
      "America/Chicago"
    );
    expect(result).toEqual({
      label: "Chanukah",
      candleCount: count,
      candleLightingTime: { day: "Weekday", time: new Date(time) },
      cityName: "Chicago, IL, USA",
    });
  });

  it("recognises the 8th day", async () => {
    const result = await getTodayChanukahEvent(
      new Date("2018-12-10T12:00:00Z"),
      coords,
      "America/Chicago"
    );
    expect(result).toEqual({ label: "8thDayChanukah" });
  });
});
