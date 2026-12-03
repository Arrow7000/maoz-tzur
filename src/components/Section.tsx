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
    <section className="Section" aria-label={title || undefined}>
      <div className="title">
        {title && <h2>{title}</h2>}
        {subtitle && <p className="Section__subtitle">{subtitle}</p>}
      </div>
      <div className="text__area">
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
              {item.title ? (
                <p className="title title--text">{item.title}</p>
              ) : null}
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

export default Section;
