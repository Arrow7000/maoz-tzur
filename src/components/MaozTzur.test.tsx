import React from "react";
import { render } from "@testing-library/react";
import { it } from "vitest";
import { MaozTzur } from "./MaozTzur";

it("renders without crashing", () => {
  render(<MaozTzur />);
});
