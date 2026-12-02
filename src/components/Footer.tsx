import React, { lazy, Suspense } from "react";
import "./Footer.css";
import type { ShowToast } from "../fun/Toast";

// Way down the page, so it can come later
const Dreidel = lazy(() => import("../fun/Dreidel"));

function Footer({ showToast }: { showToast?: ShowToast }) {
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
      </p>
    </section>
  );
}

export default Footer;
