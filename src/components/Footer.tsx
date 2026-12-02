import React from "react";
import "./Footer.css";

function Footer() {
  return (
    <section className="Footer" id="footer">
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
