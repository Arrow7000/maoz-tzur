import React from "react";
import "./Section.css";
import { textFor } from "../content";

export type ShownLanguages = Record<ExtraLanguage, boolean>;

interface Props {
  section: ContentSection;
  nusach: Nusach;
  /** Extra languages to show under each Hebrew paragraph, where available */
  languages?: ShownLanguages;
  /** Tonight is a later night of Chanukah, so first-night-only texts are dimmed */
  firstNightPassed?: boolean;
}

const extraLanguages: { key: ExtraLanguage; lang: string }[] = [
  { key: "transliteration", lang: "he-Latn" },
  { key: "english", lang: "en" },
];

function Section({ section, nusach, languages, firstNightPassed }: Props) {
  const { title, subtitle, content } = section;

  return (
    <section className="Section">
      <header className="Section__header">
        <Flame />
        {title && <h2 className="Section__title">{title}</h2>}
        {subtitle && <p className="Section__rubric">{subtitle}</p>}
      </header>
      <div className="Section__text">
        {content.map((item, i) => {
          const variant = textFor(item, nusach);
          const dimmed = !!item.firstNightOnly && !!firstNightPassed;
          const note = item.notes?.[nusach];

          return (
            <div
              key={i}
              className={`Subsection${dimmed ? " Subsection--dimmed" : ""}`}
              data-first-night-only={item.firstNightOnly ? "" : undefined}
              data-dimmed={dimmed ? "" : undefined}
            >
              {item.title ? <p className="Subsection__rubric">{item.title}</p> : null}
              {variant.hebrew.map((hebrew, j) => (
                <div key={j} className="paragraph">
                  <p className="text hebrew" lang="he">
                    {hebrew}
                  </p>
                  {extraLanguages.map(({ key, lang }) => {
                    const text = variant[key]?.[j];
                    return languages?.[key] && text ? (
                      <p
                        key={key}
                        className={`text extra extra--${key}`}
                        lang={lang}
                        dir="ltr"
                      >
                        {text}
                      </p>
                    ) : null;
                  })}
                </div>
              ))}
              {note ? (
                <p className="note" lang="en" dir="ltr">
                  {note}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** A small brass flame, the fleuron that opens each section */
const Flame = () => (
  <svg className="Section__flame" viewBox="0 0 12 20" aria-hidden="true">
    <path d="M6 1C4 5.5 1.5 8.6 1.5 12.6 1.5 16 3.6 18.6 6 18.6s4.5-2.6 4.5-6C10.5 8.6 8 5.5 6 1Z" />
  </svg>
);

export default Section;
