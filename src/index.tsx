import React from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { MaozTzur } from "./components/MaozTzur";
import { init } from "@sentry/browser";
import { theme } from "./theme";
import "./global.css";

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
