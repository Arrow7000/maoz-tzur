import React, { lazy, Suspense } from "react";
import "./Footer.css";
import type { ShowToast } from "../fun/Toast";

// Way down the page, so it can come later
const Dreidel = lazy(() => import("../fun/Dreidel"));

const newLanguageNames: Record<ExtraLanguage, string> = {
  transliteration: "transliterations",
  english: "translations",
};

interface Props {
  showToast?: ShowToast;
  /** Shown extra languages whose texts are new, so may still have mistakes */
  newLanguages?: ExtraLanguage[];
}

function Footer({ showToast, newLanguages = [] }: Props) {
  return (
    <section className="Footer" id="footer">
      {showToast && (
        <Suspense fallback={null}>
          <Dreidel showToast={showToast} />
        </Suspense>
      )}
      <p className="credits">
        Made with ❤ by{" "}
        <a href="https://adler.dev" target="_blank">
          Aron Adler
        </a>
        <br />
        Times calculated with{" "}
        <a href="https://www.hebcal.com" target="_blank">
          Hebcal
        </a>
        {" · "}
        <a href="https://github.com/Arrow7000/maoz-tzur" target="_blank">
          Source on GitHub
        </a>
        <br />
        Texts from{" "}
        <a href="https://he.wikisource.org/wiki/%D7%94%D7%A0%D7%A8%D7%95%D7%AA_%D7%94%D7%9C%D7%9C%D7%95" target="_blank">
          Wikisource
        </a>{" "}
        (CC BY-SA) and{" "}
        <a href="https://www.sefaria.org" target="_blank">
          Sefaria
        </a>
      </p>
      {newLanguages.length > 0 && (
        <p className="Footer__textsNote">
          The {newLanguages.map((l) => newLanguageNames[l]).join(" and ")} are
          new. Spotted a mistake?{" "}
          <a href="mailto:maoztzur@adler.dev?subject=Maoz%20Tzur%20text%20correction">
            Let us know
          </a>
        </p>
      )}
    </section>
  );
}

export default Footer;
