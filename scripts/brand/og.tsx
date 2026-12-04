/**
 * The social preview, 1200×630: tonight's card with all eight lights lit, and
 * the name in English and Hebrew. See og.html.
 */
import React from "react";
import { createRoot } from "react-dom/client";
import styled from "@emotion/styled";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import "@fontsource-variable/google-sans-flex/wght.css";
import "../../src/global.css";
import { Menorah } from "../../src/components/Menorah";
import { brass, fonts, theme } from "../../src/theme";

const Page = styled.div`
  position: relative;
  width: 1200px;
  height: 630px;
  display: grid;
  grid-template-columns: 470px 1fr;
  align-items: center;
  overflow: hidden;
  background:
    radial-gradient(520px 420px at 300px 300px, rgba(255, 190, 100, 0.13), transparent 70%),
    radial-gradient(900px 600px at 900px 700px, rgba(120, 110, 220, 0.1), transparent 70%),
    #0c0c1e;
  color: #ddddc8;
  text-align: left;
`;

const CardSlot = styled.div`
  justify-self: end;
  width: 360px;
`;

const Text = styled.div`
  padding: 0 80px 0 72px;
`;

const Hebrew = styled.div`
  font-family: ${fonts.hebrew};
  font-size: 64px;
  line-height: 1;
  color: ${brass.main};
  direction: rtl;
  text-align: left;
  margin-bottom: 18px;
`;

const Title = styled.h1`
  font-family: ${fonts.ui};
  font-size: 92px;
  font-weight: 400;
  letter-spacing: -1.5px;
  line-height: 1;
  margin: 0 0 28px;
  color: #f2efe0;
`;

const Sub = styled.p`
  font-family: ${fonts.ui};
  font-size: 32px;
  line-height: 1.3;
  margin: 0 0 40px;
  color: #c2c2ae;
`;

const Url = styled.div`
  font-family: ${fonts.ui};
  font-size: 24px;
  letter-spacing: 0.5px;
  color: #e1c381;
`;

const Og = () => (
  <Page>
    <CardSlot>
      <Menorah night={8} nusach="ashkenaz" />
    </CardSlot>
    <Text>
      <Hebrew>מָעוֹז צוּר</Hebrew>
      <Title>Maoz Tzur</Title>
      <Sub>
        Menorah blessings, Hanerot Halalu
        <br />
        and candle lighting times
      </Sub>
      <Url>maoztzur.com</Url>
    </Text>
  </Page>
);

createRoot(document.getElementById("root")!).render(
  <ThemeProvider theme={theme}>
    <CssBaseline />
    <Og />
  </ThemeProvider>
);
