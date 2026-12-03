import React from "react";
import { createRoot } from "react-dom/client";
import { MaozTzur } from "./components/MaozTzur";
import { init } from "@sentry/browser";

init({ dsn: "https://12b71bb4693b4815b620c1c086ebfc12@sentry.io/1862259" });

const root = createRoot(document.getElementById("root")!);

if (import.meta.env.DEV) {
  // Dev only (tree-shaken out of builds): a panel to simulate other dates
  import("./date/dev/DevDateProvider").then(({ DevDateProvider }) =>
    root.render(
      <DevDateProvider>
        <MaozTzur />
      </DevDateProvider>
    )
  );
} else {
  root.render(<MaozTzur />);
}
