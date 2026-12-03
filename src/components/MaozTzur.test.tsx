import React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MaozTzur } from "./MaozTzur";

// Tests run with TZ=UTC (see vite.config.ts)
const setToday = (iso: string) => vi.setSystemTime(new Date(iso));

const london = { latitude: 51.5, longitude: -0.12 };

function mockGeolocation(
  outcome: { coords: typeof london } | { errorCode: number }
) {
  const getCurrentPosition = vi.fn((success, failure, _options) => {
    if ("coords" in outcome) success({ coords: outcome.coords });
    else
      failure({
        code: outcome.errorCode,
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      });
  });
  Object.defineProperty(navigator, "geolocation", {
    value: { getCurrentPosition },
    configurable: true,
  });
  return getCurrentPosition;
}

function mockPermission(state: PermissionState) {
  Object.defineProperty(navigator, "permissions", {
    value: { query: vi.fn(async () => ({ state })) },
    configurable: true,
  });
}

/** The browser's own time zone (dates in tests stay in UTC) */
function mockTimezone(timeZone: string) {
  const original = Intl.DateTimeFormat.prototype.resolvedOptions;
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockImplementation(
    function (this: Intl.DateTimeFormat) {
      return { ...original.call(this), timeZone };
    }
  );
}

/** What /api/geo answers: JSON from the edge function, or Vite's index.html */
function mockGeoEndpoint(body: object | null) {
  const fetchMock = vi.fn(async () =>
    body
      ? new Response(JSON.stringify(body), {
          headers: { "content-type": "application/json" },
        })
      : new Response("<!doctype html>", { headers: { "content-type": "text/html" } })
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const austin = {
  city: "Austin",
  subdivision: { code: "TX", name: "Texas" },
  country: { code: "US", name: "United States" },
  latitude: 30.27,
  longitude: -97.74,
  timezone: "America/Chicago",
};

/** Renders and lets the location sources settle */
async function renderApp() {
  await act(async () => {
    render(<MaozTzur />);
  });
}

/** The time line on the location card, spaces normalised */
const lightingTime = () =>
  document
    .querySelector("[data-lighting-time]")
    ?.textContent?.replace(/\s+/g, " ");

const click = (name: RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });

/** The floating button that opens the nusach / language sheet */
const opener = () => screen.getByRole("button", { name: "Nusach and languages" });

/** Choose a nusach in the open sheet */
const pick = (name: RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole("radio", { name }));
  });

const openSelector = () =>
  act(async () => {
    opener().focus();
    fireEvent.click(opener());
  });

/** Escape closes it, and the page behind becomes reachable again */
async function closeSelector() {
  await act(async () => {
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  localStorage.clear();
  mockTimezone("UTC"); // not a place, so no time zone fallback
  mockGeoEndpoint(null); // like plain `vite dev`
  mockPermission("prompt");
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("without a location", () => {
  it("counts down to Chanukah", async () => {
    setToday("2026-12-02T12:00:00Z");
    await renderApp();
    screen.getByText("Chanukah starts in 2 days");
    screen.getByText("The first candle is lit on Friday, December 4.");
  });

  it("says when Chanukah starts tomorrow", async () => {
    setToday("2026-12-03T12:00:00Z");
    await renderApp();
    screen.getByText("Chanukah starts tomorrow night");
  });

  it("shows tonight's candle count and the ways to set a location", async () => {
    setToday("2026-12-06T12:00:00Z");
    await renderApp();
    screen.getByText("Three candles tonight");
    screen.getByText("Where are you lighting?");
    screen.getByRole("button", { name: /Use my location/ });
    screen.getByRole("button", { name: /Choose a city/ });
    expect(document.querySelector("svg")).not.toBeNull();
  });

  it("says to light before Shabbat on Friday", async () => {
    setToday("2026-12-04T12:00:00Z");
    await renderApp();
    screen.getByText("One candle tonight");
    screen.getByText("Light it before the Shabbat candles");
  });

  it("says to light them before Shabbat on a later Friday", async () => {
    setToday("2026-12-11T12:00:00Z");
    await renderApp();
    screen.getByText("Eight candles tonight");
    screen.getByText("Light them before the Shabbat candles");
  });

  it("says to light after Shabbat on Saturday night", async () => {
    setToday("2026-12-05T12:00:00Z");
    await renderApp();
    screen.getByText("Two candles tonight");
    screen.getByText("Light after Shabbat ends");
  });

  it("shows the 8th day message", async () => {
    setToday("2026-12-12T12:00:00Z");
    await renderApp();
    screen.getByText("No candles tonight");
    screen.getByText(/last day of Chanukah/);
    expect(screen.queryByRole("button", { name: /Use my location/ })).toBeNull();
  });
});

describe("automatic location", () => {
  it("falls back to the time zone, marked as approximate", async () => {
    setToday("2026-12-06T12:00:00Z");
    mockTimezone("Europe/London");
    await renderApp();
    expect(lightingTime()).toBe("Light at about 4:26 PM in London");
    screen.getByText(/Based on your time zone/);
    screen.getByRole("button", { name: "Use my location" });
  });

  it("prefers IP geolocation from the edge function", async () => {
    setToday("2026-12-06T12:00:00Z");
    mockTimezone("Europe/London");
    const fetchMock = mockGeoEndpoint(austin);
    await renderApp();
    expect(fetchMock).toHaveBeenCalledWith("/api/geo", expect.anything());
    expect(lightingTime()).toMatch(/^Light at \d+:\d\d PM in Austin, TX$/);
    screen.getByText(/Based on your internet connection/);
  });
});

describe("device location", () => {
  it.each([
    ["2026-12-06T12:00:00Z", "Light at 4:26 PM in London"],
    ["2026-12-04T12:00:00Z", "Shabbat candles at 3:35 PM in London"],
    ["2026-12-05T12:00:00Z", "Shabbat ends at 4:50 PM in London"],
  ])("on %s shows the lighting time", async (today, text) => {
    setToday(today);
    mockTimezone("Europe/London");
    const getCurrentPosition = mockGeolocation({ coords: london });
    await renderApp();
    await click(/Use my location/);

    expect(lightingTime()).toBe(text);
    expect(getCurrentPosition.mock.calls[0][2]).toMatchObject({
      enableHighAccuracy: false,
    });
  });

  it("is remembered and beats IP on the next visit, until reset", async () => {
    setToday("2026-12-06T12:00:00Z");
    mockTimezone("Europe/London");
    mockGeolocation({ coords: london });
    await renderApp();
    await click(/Use my location/);
    cleanup();

    mockGeoEndpoint(austin);
    await renderApp();
    expect(lightingTime()).toBe("Light at 4:26 PM in London");
    screen.getByText(/Using your device's location/);

    await click(/Reset to automatic/);
    expect(lightingTime()).toMatch(/in Austin, TX$/);
    expect(localStorage.getItem("savedLocation")).toBeNull();
  });

  it("explains when permission is denied and keeps the automatic location", async () => {
    setToday("2026-12-06T12:00:00Z");
    mockTimezone("Europe/London");
    mockGeolocation({ errorCode: 1 });
    await renderApp();
    await click(/Use my location/);

    screen.getByText(/Location is blocked for this site/);
    screen.getByText(/iPhone/);
    expect(lightingTime()).toBe("Light at about 4:26 PM in London");
    screen.getByText("Three candles tonight");
  });

  it("migrates the old askedGeo flag, locating silently if already granted", async () => {
    setToday("2026-12-06T12:00:00Z");
    localStorage.setItem("askedGeo", "1");
    mockPermission("granted");
    const getCurrentPosition = mockGeolocation({ coords: london });
    await renderApp();

    expect(getCurrentPosition).toHaveBeenCalledOnce();
    expect(lightingTime()).toBe("Light at 4:26 PM in London");
    expect(localStorage.getItem("askedGeo")).toBeNull();
  });

  it("doesn't prompt for the old askedGeo flag if not granted", async () => {
    setToday("2026-12-06T12:00:00Z");
    localStorage.setItem("askedGeo", "1");
    const getCurrentPosition = mockGeolocation({ coords: london });
    await renderApp();

    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(localStorage.getItem("askedGeo")).toBeNull();
  });
});

describe("choosing a city", () => {
  it("searches the city list and remembers the choice", async () => {
    setToday("2026-12-06T12:00:00Z");
    mockTimezone("Europe/London");
    await renderApp();
    await click(/Choose a city/);

    fireEvent.change(screen.getByPlaceholderText("Search for a city"), {
      target: { value: "jerus" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: /Jerusalem, Israel/ }));
    });

    expect(lightingTime()).toMatch(/^Light at \d+:\d\d PM in Jerusalem, Israel$/);
    screen.getByText(/Your chosen city/);
    expect(JSON.parse(localStorage.getItem("savedLocation")!)).toMatchObject({
      source: "manual",
      tzid: "Asia/Jerusalem",
    });

    await click(/Reset to automatic/);
    expect(lightingTime()).toBe("Light at about 4:26 PM in London");
  });

  it("says when nothing matches, and Escape closes the list then the picker", async () => {
    setToday("2026-12-06T12:00:00Z");
    mockTimezone("Europe/London");
    await renderApp();
    await click(/Choose a city/);
    const input = screen.getByRole("combobox", { name: "City" });
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "xyzzy" } });
    screen.getByText("No match. Try the nearest big city.");

    await act(async () => {
      fireEvent.keyDown(input, { key: "Escape" });
    });
    expect(screen.queryByText("No match. Try the nearest big city.")).toBeNull();
    screen.getByRole("combobox", { name: "City" });

    await act(async () => {
      fireEvent.keyDown(input, { key: "Escape" });
    });
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /Choose a city/ })
    );
  });
});

describe("Shehecheyanu", () => {
  const shehecheyanu = () =>
    document.querySelector<HTMLElement>("[data-first-night-only]")!;

  it.each([
    ["before Chanukah", "2026-12-02T12:00:00Z", false],
    ["on the first night", "2026-12-04T12:00:00Z", false],
    ["on the third night", "2026-12-06T12:00:00Z", true],
    ["on the eighth night", "2026-12-11T12:00:00Z", true],
    ["on the 8th day", "2026-12-12T12:00:00Z", true],
  ])("%s is dimmed: %s", async (_, today, dimmed) => {
    setToday(today);
    await renderApp();
    const el = shehecheyanu();
    expect(el.textContent).toContain(
      "This blessing is only said on the first night you light:"
    );
    expect(el.hasAttribute("data-dimmed")).toBe(dimmed);
    expect(el.classList.contains("Subsection--dimmed")).toBe(dimmed);
  });
});

describe("selector", () => {
  it("opens a non-modal sheet with the nusach as radio buttons", async () => {
    setToday("2026-12-06T12:00:00Z");
    await renderApp();
    await openSelector();
    const sheet = screen.getByRole("dialog", { name: "Nusach and languages" });
    expect(sheet.getAttribute("aria-modal")).toBe("false");
    expect(document.activeElement).toBe(sheet);
    screen.getByRole("radio", { name: "Ashkenaz", checked: true });

    await pick(/^Chabad$/);
    screen.getByRole("radio", { name: "Chabad", checked: true });
    screen.getByRole("radio", { name: "Ashkenaz", checked: false });
    expect(localStorage.getItem("savedNusach")).toBe("chabad");

    await closeSelector();
    expect(document.activeElement).toBe(opener());
    await openSelector();
    screen.getByRole("radio", { name: "Chabad", checked: true });
  });

  it("closes with the close button", async () => {
    setToday("2026-12-06T12:00:00Z");
    await renderApp();
    await openSelector();
    await click(/^Close$/);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("shows Psalm 30 only for Sefaradi and Edot HaMizrach", async () => {
    setToday("2026-12-06T12:00:00Z");
    await renderApp();
    const titles = () => [...document.querySelectorAll(".Section h2")].map((h) => h.textContent);
    expect(titles()).not.toContain("Mizmor Shir Chanukat HaBayit");
    await openSelector();
    for (const [name, shown] of [
      [/^Sefaradi$/, true],
      [/^Edot HaMizrach$/, true],
      [/^Chabad$/, false],
      [/^Temani$/, false],
    ] as const) {
      await pick(name);
      expect(titles().includes("Mizmor Shir Chanukat HaBayit"), String(name)).toBe(shown);
      expect(titles()).toContain("Maoz Tzur");
    }
  });

  it("shows the unchecked-text note only for Temani", async () => {
    setToday("2026-12-06T12:00:00Z");
    await renderApp();
    const notes = () => document.querySelectorAll(".note");
    expect(notes()).toHaveLength(0);
    await openSelector();
    await pick(/^Temani$/);
    expect([...notes()].map((n) => n.textContent)).toEqual([
      "This text hasn't yet been checked against a Yemenite siddur.",
      "This text hasn't yet been checked against a Yemenite siddur.",
    ]);
  });

  it("offers transliteration and English checkboxes, both off by default", async () => {
    setToday("2026-12-06T12:00:00Z");
    await renderApp();
    await openSelector();
    expect(screen.getAllByRole("checkbox")).toEqual([
      screen.getByRole("checkbox", { name: "Transliteration", checked: false }),
      screen.getByRole("checkbox", { name: "English translation", checked: false }),
    ]);
    expect(document.querySelector(".extra")).toBeNull();
  });
});

describe("transliteration and English", () => {
  // Placeholder data for tests only: transliteration but no English
  const sections: ContentSection[] = [
    {
      title: "Test section",
      subtitle: "",
      content: [
        {
          variants: {
            all: {
              hebrew: ["אחד", "שתיים"],
              transliteration: ["echad", "shtayim"],
            },
          },
        },
      ],
    },
  ];

  const renderWith = () =>
    act(async () => {
      render(<MaozTzur sections={sections} />);
    });

  it("only offers languages some text has, and shows them under each paragraph", async () => {
    setToday("2026-12-06T12:00:00Z");
    await renderWith();
    await openSelector();
    const toggle = screen.getByRole("checkbox", { name: /Transliteration/ });
    expect(screen.queryByRole("checkbox", { name: /English/ })).toBeNull();
    expect((toggle as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByText("echad")).toBeNull();

    await act(async () => {
      fireEvent.click(toggle);
    });
    expect((toggle as HTMLInputElement).checked).toBe(true);
    const paragraphs = [...document.querySelectorAll(".paragraph")];
    expect(paragraphs.map((p) => [...p.children].map((c) => c.textContent))).toEqual([
      ["אחד", "echad"],
      ["שתיים", "shtayim"],
    ]);
    const translit = screen.getByText("echad");
    expect(translit.getAttribute("dir")).toBe("ltr");
    expect(translit.classList.contains("extra--transliteration")).toBe(true);
    expect(localStorage.getItem("showTransliteration")).toBe("1");
  });

  it("remembers the choice", async () => {
    setToday("2026-12-06T12:00:00Z");
    localStorage.setItem("showTransliteration", "1");
    await renderWith();
    screen.getByText("shtayim");

    await openSelector();
    await act(async () => {
      fireEvent.click(screen.getByRole("checkbox", { name: /Transliteration/ }));
    });
    expect(screen.queryByText("shtayim")).toBeNull();
    expect(localStorage.getItem("showTransliteration")).toBeNull();
  });
});

describe("the note that the extra languages are new", () => {
  const note = () => document.querySelector(".Footer__textsNote");

  it("isn't shown with only the Hebrew", async () => {
    setToday("2026-12-06T12:00:00Z");
    await renderApp();
    expect(note()).toBeNull();
  });

  it("names what's shown, at the bottom of the page", async () => {
    setToday("2026-12-06T12:00:00Z");
    await renderApp();
    await openSelector();
    const toggle = (name: RegExp) =>
      act(async () => {
        fireEvent.click(screen.getByRole("checkbox", { name }));
      });

    await toggle(/English/);
    expect(note()?.textContent).toBe(
      "The translations are new. Spotted a mistake? Let us know"
    );
    expect(note()?.closest("#footer")).not.toBeNull();

    await toggle(/Transliteration/);
    expect(note()?.textContent).toMatch(/^The transliterations and translations are new\./);

    await toggle(/English/);
    expect(note()?.textContent).toMatch(/^The transliterations are new\./);
    await closeSelector();
    expect(
      screen.getByRole("link", { name: "Let us know" }).getAttribute("href")
    ).toMatch(/^mailto:/);

    await openSelector();
    await toggle(/Transliteration/);
    expect(note()).toBeNull();
  });

  it("isn't shown when no shown text has the chosen language", async () => {
    setToday("2026-12-06T12:00:00Z");
    localStorage.setItem("showEnglish", "1");
    const sections: ContentSection[] = [
      {
        title: "Test section",
        subtitle: "",
        content: [{ variants: { all: { hebrew: ["אחד"], transliteration: ["echad"] } } }],
      },
    ];
    await act(async () => {
      render(<MaozTzur sections={sections} />);
    });
    expect(note()).toBeNull();
  });
});

describe("8th-night finale", () => {
  beforeEach(() => {
    // Reduced motion: everything is lit at once, and no sparkles
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("reduce"),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });

  const finaleToast = () =>
    within(screen.getByRole("status")).queryByText("חג שמח!");

  it("says חג שמח once the 8th night's candles are lit, on every visit", async () => {
    setToday("2026-12-11T12:00:00Z");
    await renderApp();
    await act(() => new Promise((r) => setTimeout(r, 10)));
    expect(finaleToast()).not.toBeNull();

    cleanup();
    await renderApp();
    await act(() => new Promise((r) => setTimeout(r, 10)));
    expect(finaleToast()).not.toBeNull();
  });

  it("doesn't show on the 7th night", async () => {
    setToday("2026-12-10T12:00:00Z");
    await renderApp();
    await act(() => new Promise((r) => setTimeout(r, 10)));
    expect(finaleToast()).toBeNull();
  });
});
