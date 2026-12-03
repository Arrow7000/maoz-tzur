import { describe, expect, it } from "vitest";
import { content, hasLanguage, textFor } from "./content";
import { isNusach } from "./helpers";
import snapshot from "./__fixtures__/hebrewByNusach.snapshot.json";

// Snapshot of each nusach's Hebrew, taken before the content was deduplicated
// into variants. The Hebrew must not change byte for byte.
const nusachim = Object.keys(snapshot) as Nusach[];

const hebrewFor = (nusach: Nusach) =>
  content.map((section) => ({
    title: section.title,
    subsections: section.content.map((sub) => textFor(sub, nusach).hebrew),
  }));

const normalise = (s: string) => s.replace(/\s+/g, " ").trim();

describe("content", () => {
  it("snapshots every nusach", () => {
    expect(nusachim).toHaveLength(5);
    nusachim.forEach((n) => expect(isNusach(n)).toBe(true));
  });

  it.each(nusachim)("resolves text for every section for %s", (nusach) => {
    for (const section of content) {
      for (const sub of section.content) {
        const { hebrew } = textFor(sub, nusach);
        expect(hebrew.length).toBeGreaterThan(0);
        hebrew.forEach((p) => expect(p.trim()).not.toBe(""));
      }
    }
  });

  it.each(nusachim)("has unchanged Hebrew for %s", (nusach) => {
    expect(hebrewFor(nusach)).toEqual(snapshot[nusach]);
  });

  it("stores each wording once (ignoring whitespace)", () => {
    for (const section of content) {
      for (const sub of section.content) {
        const keys = Object.values(sub.variants).map((v) =>
          JSON.stringify(v.hebrew.map(normalise))
        );
        expect(new Set(keys).size).toBe(keys.length);
        if (sub.byNusach) {
          // every variant is used by some nusach
          expect(new Set(Object.values(sub.byNusach))).toEqual(
            new Set(Object.keys(sub.variants))
          );
        }
      }
    }
  });

  const allVariants = content.flatMap((section) =>
    section.content.flatMap((sub) =>
      Object.entries(sub.variants).map(
        ([id, variant]) => [`${section.title} / ${id}`, variant] as const
      )
    )
  );

  it.each(allVariants)(
    "%s has transliteration and English lined up with its Hebrew",
    (_, variant) => {
      for (const language of ["transliteration", "english"] as const) {
        const paragraphs = variant[language];
        expect(paragraphs, language).toBeDefined();
        expect(paragraphs).toHaveLength(variant.hebrew.length);
        paragraphs!.forEach((p) => {
          expect(p.trim()).not.toBe("");
          // Latin script only: no Hebrew letters or niqqud left in
          expect(p).not.toMatch(/[\u0590-\u05FF\uFB1D-\uFB4F]/);
        });
      }
    }
  );

  it("offers transliteration and English", () => {
    expect(hasLanguage(content, "transliteration")).toBe(true);
    expect(hasLanguage(content, "english")).toBe(true);
  });

  it("marks only Shehecheyanu as first night only", () => {
    const firstNightOnly = content
      .flatMap((s) => s.content)
      .filter((sub) => sub.firstNightOnly);
    expect(firstNightOnly).toHaveLength(1);
    // Compare letters only: the text mixes niqqud orders and precomposed
    // presentation forms (e.g. U+FB35 for vav with dagesh)
    const letters = firstNightOnly[0].variants.all.hebrew[0].normalize("NFD").replace(
      /[\u0591-\u05C7]/g,
      ""
    );
    expect(letters).toContain("שהחינו");
  });

  it("gives Chabad bizman / lizman (chirik) and everyone else bazman / lazman", () => {
    const [, bracha2, shehecheyanu] = content[0].content;
    // As stored: bet with dagesh (U+FB31) or lamed, then the vowel, then zayin-dagesh-shva-mem-patach-final nun
    const zman = "זְּמַן";
    const [bet, lamed] = ["בּ", "ל"];
    const [patach, chirik] = ["ַ", "ִ"];
    for (const nusach of nusachim) {
      const vowel = nusach === "chabad" ? chirik : patach;
      const other = nusach === "chabad" ? patach : chirik;
      const b2 = textFor(bracha2, nusach).hebrew[0];
      const sh = textFor(shehecheyanu, nusach).hebrew[0];
      expect(b2, nusach).toContain(bet + vowel + zman);
      expect(b2, nusach).not.toContain(bet + other + zman);
      expect(sh, nusach).toContain(lamed + vowel + zman);
      expect(sh, nusach).not.toContain(lamed + other + zman);
    }
    // The Chabad text differs from everyone else's only in that one vowel
    for (const [sub, letter] of [[bracha2, bet], [shehecheyanu, lamed]] as const) {
      expect(
        textFor(sub, "chabad").hebrew[0].replace(letter + chirik + zman, letter + patach + zman)
      ).toBe(textFor(sub, "ashkenaz").hebrew[0]);
    }
    expect(shehecheyanu.firstNightOnly).toBe(true);
  });

  it("notes that the Temani bracha 1 and Hanerot Halalu are unchecked, and nothing else", () => {
    const noted = content.flatMap((section) =>
      section.content.flatMap((sub, i) =>
        Object.entries(sub.notes ?? {}).map(([nusach, note]) => [
          `${section.title} ${i}`,
          nusach,
          note,
        ])
      )
    );
    const note = "This text hasn't yet been checked against a Yemenite siddur.";
    expect(noted).toEqual([
      ["Menorah Lighting Blessings 0", "temani", note],
      ["Hanerot Halalu 0", "temani", note],
    ]);
  });
});
