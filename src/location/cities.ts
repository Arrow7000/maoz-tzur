import classicCities from "@hebcal/core/dist/esm/cities.json";
import { extraCities } from "./extraCities";
import { allTimezonePlaces } from "./timezone";
import type { LocationInfo } from "./types";

export interface City {
  name: string;
  /** ISO 3166 country code */
  country: string;
  latitude: number;
  longitude: number;
  tzid: string;
}

let regionNames: Intl.DisplayNames | null | undefined;

/** "GB" → "United Kingdom" (falls back to the code) */
export function countryName(code: string): string {
  if (regionNames === undefined) {
    try {
      regionNames = new Intl.DisplayNames(["en"], { type: "region" });
    } catch {
      regionNames = null;
    }
  }
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

export const cityLabel = (city: City) => `${city.name}, ${countryName(city.country)}`;

const normalise = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

let cache: City[] | undefined;

/**
 * Hebcal's ~65 classic cities (the big Jewish communities), a few more
 * communities, and one city per IANA time zone, deduplicated by name and
 * country.
 */
export function allCities(): City[] {
  if (cache) return cache;
  const byKey = new Map<string, City>();
  const add = (city: City) => {
    const key = `${normalise(city.name)}|${city.country}`;
    if (!byKey.has(key)) byKey.set(key, city);
  };
  for (const entry of [...classicCities, ...extraCities]) {
    const [name, country, lat, lng, tzid] = entry.split("|");
    add({ name, country, latitude: +lat, longitude: +lng, tzid });
  }
  for (const place of allTimezonePlaces()) {
    add({
      name: place.city,
      country: place.country,
      latitude: place.latitude,
      longitude: place.longitude,
      tzid: place.tzid,
    });
  }
  cache = [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
  return cache;
}

/**
 * Cities matching a search: names starting with the query first, then any
 * word of the name or country starting with it, then anything containing it.
 */
export function searchCities(query: string, limit = 8, cities = allCities()): City[] {
  const q = normalise(query.trim());
  if (!q) return [];
  const scored: [number, City][] = [];
  for (const city of cities) {
    const name = normalise(city.name);
    const full = normalise(cityLabel(city));
    const score = name.startsWith(q)
      ? 0
      : full.split(/[\s,()-]+/).some((word) => word.startsWith(q))
        ? 1
        : full.includes(q)
          ? 2
          : -1;
    if (score >= 0) scored.push([score, city]);
  }
  return scored
    .sort(([a], [b]) => a - b) // stable, so alphabetical within a score
    .slice(0, limit)
    .map(([, city]) => city);
}

export const cityLocation = (city: City): LocationInfo => ({
  latitude: city.latitude,
  longitude: city.longitude,
  tzid: city.tzid,
  label: cityLabel(city),
  source: "manual",
});

/** Great-circle distance in km */
export function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The nearest known city within `maxKm`, to name a device position */
export function nearestCity(
  point: { latitude: number; longitude: number },
  maxKm = 30,
  cities = allCities()
): City | null {
  let best: City | null = null;
  let bestKm = maxKm;
  for (const city of cities) {
    const km = distanceKm(point, city);
    if (km <= bestKm) {
      best = city;
      bestKm = km;
    }
  }
  return best;
}
