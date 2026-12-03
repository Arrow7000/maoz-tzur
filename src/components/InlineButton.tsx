import React, { FC, ReactNode } from "react";
import { ButtonBase } from "@mui/material";
import { brass, creamMuted } from "../theme";

/** A brass text button that sits inside a line of text, 44px tall to tap */
export const InlineButton: FC<{
  children: ReactNode;
  onClick: VoidFunction;
  expanded?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
}> = ({ children, onClick, expanded, disabled, type = "button" }) => (
  <ButtonBase
    type={type}
    onClick={onClick}
    aria-expanded={expanded}
    disabled={disabled}
    sx={{
      minHeight: 44,
      px: 0.5,
      mx: -0.5,
      verticalAlign: "baseline",
      gap: 0.5,
      font: "inherit",
      color: brass.main,
      textDecoration: "underline",
      textDecorationColor: "var(--outline)",
      textUnderlineOffset: 3,
      borderRadius: 0.5,
      "&:hover": { textDecorationColor: "currentColor" },
      "&.Mui-disabled": { color: creamMuted },
    }}
  >
    {children}
  </ButtonBase>
);
