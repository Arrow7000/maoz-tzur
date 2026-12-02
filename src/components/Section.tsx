import React from "react";
import "./Section.css";
import { textFor } from "../content";
import { SpeakButton } from "../fun/SpeakButton";

export type ShownLanguages = Record<ExtraLanguage, boolean>;

interface Props {
  section: ContentSection;
  nusach: Nusach;
  /** Extra languages to show under each Hebrew paragraph, where available */
  languages?: ShownLanguages;
  /** Tonight is a later night of Chanukah, so first-night-only texts are dimmed */
  firstNightPassed?: boolean;
  /** A Hebrew voice to read paragraphs aloud with, if the browser has one */
  voice?: SpeechSynthesisVoice | null;
}

const extraLanguages: { key: ExtraLanguage; lang: string }[] = [
  { key: "transliteration", lang: "he-Latn" },
  { key: "english", lang: "en" },
];

function Section({ section, nusach, languages, firstNightPassed, voice }: Props) {
  const { title, subtitle, content } = section;

  return (
    <div className="Section">
      <div className="title">
        {title && <h3>{title}</h3>}
        {subtitle && <h4>{subtitle}</h4>}
      </div>
      <div className="text__area">
        {content.map((item, i) => {
          const variant = textFor(item, nusach);
          const dimmed = !!item.firstNightOnly && !!firstNightPassed;

          return (
            <div
              key={i}
              className={`Subsection${dimmed ? " Subsection--dimmed" : ""}`}
              data-first-night-only={item.firstNightOnly ? "" : undefined}
              data-dimmed={dimmed ? "" : undefined}
            >
              {item.title ? (
                <h6 className="title title--text">{item.title}</h6>
              ) : null}
              {variant.hebrew.map((hebrew, j) => (
                <div key={j} className="paragraph">
                  {voice && (
                    <SpeakButton
                      id={`${title}-${i}-${j}`}
                      text={hebrew}
                      voice={voice}
                    />
                  )}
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
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Section;
