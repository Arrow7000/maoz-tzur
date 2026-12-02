import { describe, expect, it } from "vitest";
import { content, isAllContent } from "./content";
import { isNusach } from "./helpers";
import snapshot from "./__fixtures__/hebrewByNusach.snapshot.json";

// Snapshot of each nusach's Hebrew, taken before the content was deduplicated
// into variants. The Hebrew must not change byte for byte.
const nusachim = Object.keys(snapshot) as Nusach[];

const hebrewFor = (nusach: Nusach) =>
  content.map((section) => ({
    title: section.title,
    subsections: section.content.map((sub) =>
      isAllContent(sub.texts) ? sub.texts.all : sub.texts[nusach]
    ),
  }));

describe("content", () => {
  it("snapshots every nusach", () => {
    expect(nusachim).toHaveLength(5);
    nusachim.forEach((n) => expect(isNusach(n)).toBe(true));
  });

  it.each(nusachim)("has unchanged Hebrew for %s", (nusach) => {
    expect(hebrewFor(nusach)).toEqual(snapshot[nusach]);
  });
});
