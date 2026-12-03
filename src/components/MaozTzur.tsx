import React, { useEffect, useMemo, useState } from "react";
import "./MaozTzur.css";
import { content, hasLanguage, sectionsFor, textFor } from "../content";
import { LanguageToggle, Selector } from "./Selector";
import { CandleCount } from "./CandleCount/CandleCount";
import { Menorah } from "./Menorah";
import Section, { ShownLanguages } from "./Section";
import Footer from "./Footer";
import { isNusach } from "../helpers";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { useDevNow, useNow } from "../date/now";
import { toDayKey } from "../date/simulatedDate";
import { useLocation } from "../location/useLocation";
import { getChanukahInfo } from "../chanukah";
import { installConsoleGreeting } from "../fun/consoleGreeting";
import { Toast, useToast } from "../fun/Toast";
import { useFinale } from "../fun/useFinale";
import { useDiscoMode } from "../fun/useDiscoMode";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

const savedNusachKey = "savedNusach";

/** `key` is where the on/off choice is saved in localStorage */
const languageOptions: { value: ExtraLanguage; label: string; key: string }[] =
  [
    {
      value: "transliteration",
      label: "Transliteration",
      key: "showTransliteration",
    },
    { value: "english", label: "English", key: "showEnglish" },
  ];

/** The first few words of the first text in a language, e.g. "Baruch atah Adonai…" */
function sampleOf(
  sections: ContentSection[],
  nusach: Nusach,
  language: ExtraLanguage
): string | undefined {
  for (const section of sections) {
    for (const item of section.content) {
      const first = textFor(item, nusach)[language]?.[0];
      if (first) return first.split(/\s+/).slice(0, 6).join(" ").replace(/[,;:.]$/, "") + "…";
    }
  }
}

interface Props {
  /** The texts to show; tests can pass their own */
  sections?: ContentSection[];
}

export function MaozTzur({ sections = content }: Props) {
  const [savedNusach, setSavedNusach] = useLocalStorage(savedNusachKey);
  const defaultNusach = isNusach(savedNusach) ? savedNusach : null;

  useEffect(() => {
    if (!defaultNusach) {
      setSavedNusach(); // clear it if invalid
    }
  }, []);

  const [nusach, setNusach] = useState<Nusach>(defaultNusach ?? "ashkenaz");

  const changeNusach = (newNusach: Nusach) => {
    setNusach(newNusach);
    setSavedNusach(newNusach);
  };

  const nusachim: Option<Nusach>[] = [
    { label: "Ashkenaz", value: "ashkenaz" },
    { label: "Sefaradi", value: "sefardi" },
    { label: "Edot HaMizrach", value: "edotHamizrach" },
    { label: "Chabad", value: "chabad" },
    { label: "Temani", value: "temani" },
  ];

  const [savedTransliteration, setSavedTransliteration] = useLocalStorage(
    languageOptions[0].key
  );
  const [savedEnglish, setSavedEnglish] = useLocalStorage(
    languageOptions[1].key
  );
  const shownLanguages: ShownLanguages = {
    transliteration: savedTransliteration === "1",
    english: savedEnglish === "1",
  };
  const toggleLanguage = (language: ExtraLanguage) => {
    const set =
      language === "transliteration" ? setSavedTransliteration : setSavedEnglish;
    set(shownLanguages[language] ? undefined : "1");
  };
  // The texts this nusach says
  const shownSections = sectionsFor(sections, nusach);
  // Only offer languages that some shown text actually has
  const languageToggles: LanguageToggle[] = languageOptions
    .filter(({ value }) => hasLanguage(shownSections, value))
    .map(({ value, label }) => ({
      value,
      label,
      on: shownLanguages[value],
      sample: sampleOf(shownSections, nusach, value),
    }));

  const today = useNow();
  const chanukahInfo = useMemo(() => getChanukahInfo(today), [today]);
  // Before Chanukah people read ahead, so only dim once the first night is over
  const firstNightPassed =
    chanukahInfo.type === "eighthDay" ||
    (chanukahInfo.type === "night" && chanukahInfo.night > 1);
  const location = useLocation();
  const reducedMotion = usePrefersReducedMotion();
  const [toast, showToast] = useToast();
  const devNow = useDevNow();
  const onAllLit = useFinale(chanukahInfo, showToast, reducedMotion);
  const { disco, onShamashTap } = useDiscoMode(() =>
    showToast({ text: "Disco chanukiah! 🪩", detail: "For one minute only" })
  );

  useEffect(() => {
    installConsoleGreeting();
  }, []);

  return (
    <section className="MaozTzur">
      <div className="MaozTzur__inner">
        {/* The menorah lights the page: its glow grows with each night */}
        <header
          className="MaozTzur__hero"
          style={
            {
              "--glow":
                chanukahInfo.type === "night" ? 0.3 + (0.7 * chanukahInfo.night) / 8 : 0,
            } as React.CSSProperties
          }
        >
          <Menorah
            // A new day (e.g. moved in the dev date panel) or a dev "Replay
            // finale" relights it from scratch
            key={`${toDayKey(today)}#${devNow.replay}`}
            night={chanukahInfo.type === "night" ? chanukahInfo.night : null}
            nusach={nusach}
            onAllLit={onAllLit}
            disco={disco}
            onShamashTap={onShamashTap}
          />
          <CandleCount
            today={today}
            info={chanukahInfo}
            location={location}
          />
        </header>
        {shownSections.map((section) => (
          <Section
            key={section.title}
            section={section}
            nusach={nusach}
            languages={shownLanguages}
            firstNightPassed={firstNightPassed}
          />
        ))}
        <Footer
          showToast={showToast}
          newLanguages={languageToggles
            .filter(({ on }) => on)
            .map(({ value }) => value)}
        />
      </div>
      <Selector
        selectedNusach={nusach}
        nusachimOptions={nusachim}
        setNusach={changeNusach}
        languageToggles={languageToggles}
        toggleLanguage={toggleLanguage}
      />
      <Toast toast={toast} />
    </section>
  );
}
