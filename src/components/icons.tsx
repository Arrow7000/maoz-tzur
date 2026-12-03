import React from "react";
import SvgIcon, { SvgIconProps } from "@mui/material/SvgIcon";

// The site's few icons, drawn as 1.5px hairlines on a 24px grid to match the
// brass hairlines elsewhere (rather than pulling in @mui/icons-material)

const hairline = (paths: React.ReactNode, name: string) => {
  const Icon = (props: SvgIconProps) => (
    <SvgIcon
      {...props}
      sx={[
        {
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.5,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        ...(Array.isArray(props.sx) ? props.sx : [props.sx]),
      ]}
    >
      {paths}
    </SvgIcon>
  );
  Icon.displayName = `${name}Icon`;
  return Icon;
};

export const CloseIcon = hairline(<path d="M6 6l12 12M18 6 6 18" />, "Close");

export const MyLocationIcon = hairline(
  <>
    <circle cx="12" cy="12" r="6.5" />
    <circle cx="12" cy="12" r="1.5" />
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
  </>,
  "MyLocation"
);

export const SearchIcon = hairline(
  <>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="m15 15 5 5" />
  </>,
  "Search"
);

/** A small arrow out of the page, for links that open another site */
export const OpenInNewIcon = hairline(<path d="M8 16 16.5 7.5M9.5 7.5h7v7" />, "OpenInNew");
