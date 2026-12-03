import React, { lazy, ReactNode, Suspense } from "react";
import { Box, Link, Typography } from "@mui/material";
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

const External = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} target="_blank" rel="noopener">
    {children}
  </Link>
);

function Footer({ showToast, newLanguages = [] }: Props) {
  return (
    <Box
      component="section"
      id="footer"
      // Room at the bottom so the FAB and toasts never cover it
      sx={{ px: 2, pt: 2, pb: "calc(112px + env(safe-area-inset-bottom))" }}
    >
      {showToast && (
        <Suspense fallback={null}>
          <Dreidel showToast={showToast} />
        </Suspense>
      )}
      <Typography
        variant="bodyMedium"
        component="div"
        sx={{ mb: 4, color: "text.secondary", "& p": { m: 0, mt: 0.5 } }}
      >
        <p>
          Made with ❤ by <External href="https://adler.dev">Aron Adler</External>
        </p>
        <p>
          Times from <External href="https://www.hebcal.com">Hebcal</External>.
          Texts from{" "}
          <External href="https://he.wikisource.org/wiki/%D7%94%D7%A0%D7%A8%D7%95%D7%AA_%D7%94%D7%9C%D7%9C%D7%95">
            Wikisource
          </External>{" "}
          (CC BY-SA) and <External href="https://www.sefaria.org">Sefaria</External>.
        </p>
        <p>
          <External href="https://github.com/Arrow7000/maoz-tzur">Source on GitHub</External>
        </p>
      </Typography>
      {newLanguages.length > 0 && (
        // A quiet footnote about the transliterations / translations
        <Typography
          variant="bodySmall"
          component="p"
          className="Footer__textsNote"
          sx={{
            maxWidth: "30em",
            textWrap: "balance",
            mx: "auto",
            mt: -2,
            mb: 4,
            color: "text.secondary",
          }}
        >
          The {newLanguages.map((l) => newLanguageNames[l]).join(" and ")} are
          new. Spotted a mistake?{" "}
          <Link href="mailto:maoztzur@adler.dev?subject=Maoz%20Tzur%20text%20correction">
            Let us know
          </Link>
        </Typography>
      )}
    </Box>
  );
}

export default Footer;
