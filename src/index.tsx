import React from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { MaozTzur } from "./components/MaozTzur";
import { init } from "@sentry/browser";
import { theme } from "./theme";
import "./global.css";
// Self-hosted fonts: only the weights used. Each file covers a script subset
// (unicode-range), so browsers fetch just the ones the page needs.
// EB Garamond (variable, roman and italic) for all the Latin text; Frank Ruhl
// Libre for the Hebrew
import "@fontsource-variable/eb-garamond/wght.css";
import "@fontsource-variable/eb-garamond/wght-italic.css";
import "@fontsource/frank-ruhl-libre/400.css";
import "@fontsource/frank-ruhl-libre/700.css"; // bold Hebrew: dreidel, toasts

init({ dsn: "https://12b71bb4693b4815b620c1c086ebfc12@sentry.io/1862259" });

const root = createRoot(document.getElementById("root")!);

const render = (app: React.ReactNode) =>
  root.render(
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      {app}
    </ThemeProvider>
  );

if (import.meta.env.DEV) {
  // Dev only (tree-shaken out of builds): a panel to simulate other dates
  import("./date/dev/DevDateProvider").then(({ DevDateProvider }) =>
    render(
      <DevDateProvider>
        <MaozTzur />
      </DevDateProvider>
    )
  );
} else {
  render(<MaozTzur />);
}
