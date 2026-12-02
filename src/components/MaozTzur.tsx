import React, { useEffect, useMemo, useState } from "react";
import "./MaozTzur.css";
import { content } from "../content";
import { Selector } from "./Selector";
import { CandleCount } from "./CandleCount/CandleCount";
import { Menorah, numToDayMap } from "./Menorah";
import Section from "./Section";
import Footer from "./Footer";
import { isNusach } from "../helpers";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { useToday } from "../hooks/useToday";
import { useLocation } from "../location/useLocation";
import { getChanukahInfo } from "../chanukah";

const savedNusachKey = "savedNusach";

export function MaozTzur() {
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

  const today = useToday();
  const chanukahInfo = useMemo(() => getChanukahInfo(today), [today]);
  const location = useLocation();

  useEffect(() => {
    console.log(
      "Hi there fellow developer 👋\nCheck out my other projects at https://github.com/Arrow7000"
    );
  }, []);

  return (
    <section className="MaozTzur">
      <div className="MaozTzur__inner">
        <Menorah
          day={
            chanukahInfo.type === "night"
              ? numToDayMap[chanukahInfo.night] ?? null
              : null
          }
        />
        <CandleCount
          today={today}
          info={chanukahInfo}
          location={location.state}
          requestLocation={location.requestBrowserLocation}
        />
        {content.map((section) => (
          <Section key={section.title} section={section} nusach={nusach} />
        ))}
        <Footer />
      </div>
      <Selector
        selectedNusach={nusach}
        nusachimOptions={nusachim}
        setNusach={changeNusach}
      />
    </section>
  );
}
