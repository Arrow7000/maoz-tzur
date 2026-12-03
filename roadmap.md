# Roadmap

## Feature Roadmap (committed / in-progress work)

- [x] List location of chosen candle lighting time (Dec 2026: every time says where it's for, e.g. "In Austin, TX…", plus which source it came from)
- [x] Allow user to change location of candle lighting time (Dec 2026: "Use my location", a searchable city picker, and "Reset to automatic"; choices are saved)
- [x] Add nusach Sefardi / Edut HaMizrach / Chabad / Temani content & keep the selector
    - [x] Ashkenaz (existing)
    - [x] Sefaradi (existing)
    - [x] Chabad — fixed to the correct Arizal-based bracha (`ner ḥanukkah`, no `shel`) & corrected Hanerot text
        - Dec 2026: Hanerot Hebrew now word for word from Sefaria's Weekday Siddur Chabad (Wikisource text); bracha 1 checked against it, same words. Chabad.org blocks automated fetching, so still to check by hand against a printed Tehillat Hashem
        - [x] That siddur has `בִּזְּמַן` (bracha 2) and `לִזְּמַן` (Shehecheyanu) where others say `בַּזְּמַן` / `לַזְּמַן`; Chabad now has its own variants of both, differing only in that vowel (Dec 2026)
    - [x] Edot HaMizrach — added (compact Hanerot form per Ben Ish Chai / Kaf HaChaim). Dec 2026: Hanerot Hebrew now word for word from Sefaria's Siddur Edot HaMizrach (Shaliehsaboo Edition, CC0); brachot checked against it, same words (it spells אֱלֹהֵינוּ / שֶׁהֶחֱיָֽינוּ in full and writes the Name יְהֹוָה)
    - [x] Temani — added (Yemenite Baladi, per the Maharitz Tiklal)
        - [ ] Dec 2026: bracha 1 and Hanerot Halalu not yet checked against a Yemenite siddur; the site says so under them when Temani is selected (`notes` in `src/content.ts`). Remove the notes once checked
- [x] Mizmor Shir Chanukat HaBayit (Psalm 30) after Hanerot Halalu, for Sefaradi and Edot HaMizrach only (Dec 2026; sections/subsections can now be limited with `onlyFor`)
    - Hebrew: Sefaria's Siddur Edot HaMizrach (Shaliehsaboo Edition, CC0), which has the whole psalm; cantillation and the inline verse reference removed, ketiv/qere given as the qere, kamatz katan as a plain kamatz. Matches the old `mizmor-shir.txt` letter for letter and vowel for vowel (that file is now deleted)
    - English: JPS 1917 (PD, via Sefaria), modernised (thee/thou → You) and lightly revised. Transliteration original, needs review
- [ ] Source all texts in `hanerot.txt` (now a labelled multi-nusach reference) & get a competent Hebrew review
    - [ ] **Needs a knowledgeable human review** (Dec 2026): every transliteration, and the original English translations below. Each variant's source is in a comment in `src/content.ts`
    - Transliterations: **all original** (Sephardi/Israeli pronunciation, scheme documented at the top of `src/content.ts`)
    - English from free sources: the three blessings (Sefaria Community Translation, CC0, lightly adapted to each wording)
    - English based on Singer 1915 (PD) but reworked, so review as original: Ashkenaz Hanerot Halalu (expanded to match its longer wording)
    - English for Maoz Tzur stanzas 1–5: Singer 1915 (PD, on Sefaria), modernised (thee/thou → You) and lightly revised
    - English lightly reworded from the Sefaria Community Translation (CC0): Maoz Tzur stanza 6 (Chasof)
    - English that is **original**: Hanerot Halalu for Sefardi, Chabad, Edot HaMizrach and Temani
    - English for Mizmor Shir Chanukat HaBayit (Psalm 30): JPS 1917 (PD, on Sefaria), modernised (thee/thou → You) and lightly revised
    - **Provenance (found Dec 2026 in the WhatsApp chat with Rabbi Roselaar):** on 23 Oct 2019 he sent links to Hebrew Wikisource ("סדר הדלקת נרות חנוכה" / "הנרות הללו") and a Mako article. Our Ashkenaz and Sefaradi Hanerot Halalu are word for word Wikisource's "הנוסח האשכנזי" / "הנוסח הספרדי" (CC BY-SA, credited in the footer). Wikisource doesn't name which Sephardi siddur its text comes from. Our Temani text closely follows the Masechet Soferim version on the same page
    - Hebrew to double-check: `בַּזְמַן` (no dagesh) in most Hanerot variants vs `בַּזְּמַן` in the bracha, and `הָפּוּרְקָן` / `הָגְּבוּרוֹת` / `הָחֲנֻכָּה` (kamatz under the article) in the Sefardi Hanerot (these are in the Wikisource source too, so they weren't introduced by us, but they're probably still errors)

## Ideas & Feature Requests

### Menorah visuals & animation
- [x] When the user has the **Chabad** nusach selected, swap the menorah SVG to one with straight branches instead of the curved ones 🙃 (the classic "Rambam-style" straight-line chanukiah) — `src/components/Menorah.tsx` (Dec 2026)
- [x] Make the menorah look slightly 3D and a bit more ornate (shadows, metal gradient, engraved base) (Dec 2026: brass gradients, shaded branches, cups, candles, stepped engraved base; unlit candles have no flame)
- [x] Let the user tilt/rotate the menorah slightly by dragging with a finger (like peeking around a hologram) — constrained tilt, not full 3D (Dec 2026: ±15°, springs back, vertical swipes still scroll, off under reduced motion)
- [x] When candles light up, **animate them igniting in halachic order**: the newest candle (leftmost) first → moving rightwards, i.e. "leftmost candle first, moving towards the right", then the shamash last after a longer pause so it reads as a different kind of light (Dec 2026: on load and when the night changes; all lit at once under reduced motion)
- [x] Make lit candle flames gently flicker / waver so they look like real flames (Dec 2026: with a soft glow; still under reduced motion)
- [x] Grey out the *shehecheyanu* blessing (and its title) on nights 2–8, since it's only said on the first night (Dec 2026: dimmed on nights 2–8 and the 8th day; normal before Chanukah and on night 1)

### Location / timing reliability
- [x] **Investigated (Sep 2026):** the app already sends raw coords to Hebcal (`geo=pos&latitude=…&longitude=…` in `CandleCountHelpers.ts`), so there's no separate *timing* call to Google. The only Google Maps call is **reverse geocoding** to get a pretty city name for "In {city} one lights…". Testing Hebcal `geo=pos`: its `location.city` just echoes the coords ("40°42′N 74°0′W…"), it does **not** reverse-geocode. So options:
    - [x] Drop the city name entirely and delete the Google Maps call (Dec 2026: times are now computed locally with `@hebcal/core`, no Hebcal/Google network calls; `LocationInfo.label` is ready for a city name from a future source)
    - [ ] Or swap Google for a keyless reverse-geocoder (e.g. OpenStreetMap Nominatim) with caching
    - [ ] Or check if Hebcal's newer API (v2 / `geo=city` endpoints) can return a city from coords, so we keep the nice UX with one fewer vendor
    - ⚠️ The key is removed from the code but is still in git history — **revoke it in the Google Cloud console** (user action).
- [x] **Bug (Dec 2026, still worth a check on a real Android device):** granting only **coarse location** (Android) breaks things. Device location is now an opt-in refinement on top of an automatic IP/time-zone location, so a coarse or failed fix can't leave the page without a time. Geolocation now uses `enableHighAccuracy: false`, `maximumAge` 1h and a 10s timeout, and the candle count no longer depends on location at all. Investigate why (likely high-accuracy assumption, timeout, or `PositionUnavailable` with low accuracy) and handle coarse location just as well as precise
- [x] Improve messaging when the user denies/limits location (Dec 2026: says how to re-enable on iPhone Safari and Android Chrome, and keeps showing the automatic location)
- [x] Show candle count, lit menorah, countdown and 8th-day message without any location; location only adds the lighting time (Dec 2026)
- [x] Friday / Motzei Shabbat wording: light before Shabbat candles (with the time) / after Shabbat ends (with the time)
- [x] More location sources plugged into `src/location` (Dec 2026): saved choice (manual/device) → Netlify edge IP geolocation (`/api/geo`) → time zone (tzdata coords, marked approximate). Failures go to Sentry as breadcrumbs + one info message per kind per page load, no coordinates
    - [ ] **User:** after deploying, check `https://maoztzur.com/api/geo` returns your city as JSON and the page shows "Based on your internet connection"

### Selector / UI clarity
- [x] Make it far clearer that the floating "Aא" button opens the nusach / language switcher:
    - [x] Swap the cryptic "Aא" for a clearer affordance (Dec 2026: a "Nusach Ashkenaz" pill)
    - [x] Give the active nusach a more obvious "selected" treatment and show the current choice next to the opener
    - [ ] Possibly auto-open the switcher once on first visit (one-time hint) — see old README idea re: flash on page load
- [ ] Show each nusach in its own script/spelling? (nice-to-have, probably overkill)

### Misc
- [x] Add English transliteration of the Hebrew (per old README) (Dec 2026: every variant has a Sephardi/Israeli transliteration and an English translation, shown with the "Also show" toggles; both need review, see "Source all texts" above)
- [x] Credit HebCal (old README todo) (Dec 2026: in the footer, with a link to the GitHub repo)
- [ ] Consider a shareable "tonight's lighting" card (candle count + time + text)

## Fun ideas & easter eggs 👀

- [ ] **Interactive lighting tutorial:** tap the shamash to "light" it, it then prompts you through the real ceremony — reciting each bracha as you go, then lighting candles left→right. Great for first-timers.
- [x] **Spin-the-dreidel mini game:** a tiny dreidel you tap to spin; lands on נ/ג/ה/ש with a playful toast ("Gimmel — take all the gelt!"). (Dec 2026: above the footer credits, lazy-loaded; פ instead of ש on Israel time; the result is announced in a live region)
- [ ] **Latke vs sufganiyah poll:** hidden counter/emoji wars at the bottom of the page; every Chanukah visit votes.
- [x] **8th-night finale:** confetti + a little "חג שמח!" burst when you've lit all 8 candles (only on the real 8th night, naturally). (Dec 2026: gold/blue sparkles from a lazy-loaded canvas + a toast after the lighting animation, every time the 8th night is shown; toast only under reduced motion)
- [x] **Konami code easter egg** (↑↑↓↓←→←→BA) — switches the menorah to a hidden disco/neon chanukiah for a minute. (Dec 2026: neon glow cycling through colours for 60s; on touch screens tap the shamash 7 times quickly; holds still under reduced motion)
- [x] **Developer console greeting:** keep the existing "Hi there fellow developer 👋" message, and add a hidden ASCII-art menorah + "חג שמח" printed when the user types `maoz` in the console. (Dec 2026: `maoz` is a getter on `window`, in `src/fun/consoleGreeting.ts`)
- [ ] **Read the blessings aloud** (Web Speech API TTS): a little speaker button next to each bracha with a decent Hebrew voice. Great accessibility win too. (Removed Dec 2026: device TTS voices are unreliable/female-only on Apple; revisit with human-recorded audio (male voice) per text variant)
- [ ] **"Light for me" simulation:** when you're not near a real chanukiah (travel, office, hospital), a tap plays a silent timed animation of tonight's lighting you can follow along with.
- [ ] **Countdown doodle:** in the off-season show 🕎 + 🍩 countdown with fun fact of the day.
- [ ] **Tap the flame:** candles that "blow out" with a little whoosh if you tap/tilt the phone (maybe only as an explicit toy mode so it never messes up the real "state").
- [ ] **Sufganiyah/jelly-donut "pong":** over-ambitious, but a tiny one-button game for the 8 days.
- [ ] **Honour roll / credits easter egg:** typing `latke` reveals a hidden contributor credit + link to the repo octocat (the footer now links the GitHub repo).

## Bugs to fix

- [x] Coarse location on Android breaks the lighting-time lookup (fixed by the location layer; verify on a device; see Ideas above)
- [x] Hard-coded Google Maps API key in `src/components/CandleCount/CandleCountHelpers.ts` removed (Dec 2026)
    - [ ] **User:** revoke/rotate the key in the Google Cloud console, since it's still in git history
- [x] The floating nusach button ("Aא") gives no hint what it does (Dec 2026: now shows "Nusach" and the current choice)
- [x] `MaozTzur.test.tsx` imports a default export that doesn't exist — fixed; now tests the rendered candle count, Friday/Saturday wording and location flow

## Visual redesign: notes for a future session (Dec 2026)

Current verdict: the site looks amateurish. The buttons, toggles, panel borders and selector all look hand-styled and inconsistent.

- [ ] **Adopt a Material Design component library.** Material inspired the original round floating button that opens the versions panel, and it suits a simple single-page site. Options to weigh: MUI (React, mature, themeable; heavier bundle), Material Web components (`@material/web`, Material 3, framework-agnostic web components) or a lighter M3-styled kit. Check how each library's bundle size compares with today's small site.
    - [x] Dec 2026: chose MUI (`@mui/material` with Emotion; styled-components was dropped later in Dec 2026). Adds about 95 KB raw / 33 KB gzip to the main bundle.
    - [x] Keep the current colour scheme as the theme: dark navy background (`#000011` / `#223`), cream `#ddddc8` foreground, brass accents from the new menorah. Use a dark M3 theme seeded from these. (Dec 2026: `src/theme.ts`, a dark MUI theme with brass `#c8ac6c` as primary; `cssVariables` puts the palette on :root as `--mui-palette-*` for the plain CSS files, plus `--font-*` and `--type-*` tokens. CssBaseline replaced the old normalize.css / main.css)
    - [x] Restyle with real components: a FAB for the nusach/language panel (bottom sheet on mobile, side sheet or dialog on desktop), segmented buttons or chips for nusach, switches for transliteration/English, cards or list items for the location block ("Not in X?", city picker as an autocomplete), text buttons for links, snackbars for toasts (dreidel, 8th night). (Dec 2026: an extended FAB showing the nusach opens a bottom sheet on phones and a dialog from 600px; nusach as filter chips in a two-column grid, languages as M3 switches in a list. The location block is a tonal card: contained/outlined buttons when there's no location, text buttons to refine it, MyZmanim as an outlined button, the city picker an `Autocomplete`. Toasts are an inverse (cream) snackbar inside the same live region. Footer links are MUI `Link`s without the glow; the dreidel is an `IconButton`; the dev date control is a `Chip`. Component overrides live in `theme.ts` `components`; the icons are inlined in `src/components/icons.tsx`. The menorah's two wrappers moved to Emotion, so styled-components is gone. Bundle: 603 KB raw / 208 KB gzip before, 772 KB / 258 KB after)
    - [x] Typography: revisit Open Sans. Pick a proper Hebrew face for the liturgy (e.g. Frank Ruhl Libre / David Libre / Taamey Frank for nikud quality) and a matching Latin face. Use a consistent type scale. (Dec 2026: self-hosted via `@fontsource`: Source Sans 3 for UI and transliteration, Frank Ruhl Libre for headings and English; one type scale in `src/theme.ts`. Frank Ruhl Libre is on trial for the Hebrew too, to compare with Shofar: switch back with the `hebrew` line in `fonts` in `src/theme.ts`)
    - [ ] Consistent spacing, elevation and motion tokens instead of ad-hoc CSS. (Dec 2026: spacing 8px and radii 6 / 12 / 20 by hierarchy are in the theme, no elevation at all (tonal Dusk surface only), focus is a 2px Candlelight ring. Left: `Section.css` and `MaozTzur.css` are plain CSS on theme variables, and there are no motion tokens beyond a few fixed durations)
- [x] **Designed pass over the MUI components** (Dec 2026, after "still looks very basic. and ugly"). The plan: a printed siddur page held up to a brass menorah, not an app.
    - Palette: Midnight `#000011` page, Dusk `#14152e` (the one raised surface), Wax `#ddddc8` text, Ash `#9d9c8e` secondary text, Brass `#c8ac6c` (only the time, rubrics, the chosen option, focus), Candlelight `#f0e2b6` (tonight's sentence). Brass hairlines instead of grey borders; no shadows, cards, chips, switches or ripples.
    - Type: EB Garamond (self-hosted variable, roman and italic) for all the Latin text, replacing Source Sans 3 and Frank Ruhl Libre's Latin. Garamond's romans were cut in the same Paris shops as Le Bé's Hebrew types, and it has sat beside square Hebrew in printed siddurim since. The Hebrew (`fonts.hebrew`) is unchanged. If it reads too small for some, Alegreya is the fallback idea (same lineage, larger x-height).
    - Hero: a larger menorah over a warm glow that grows each night, then one sentence: "Four candles tonight" / "Light them at 4:26 pm in London" (Friday: "Light it before the Shabbat candles, which are at …"; Motzei Shabbat: "Light them after Shabbat ends, at …"). The time is the only brass in it. Under it, the caveat ("Approximate, from your time zone.") and a quiet "Change place" that opens "Use my location", the city search and "Reset to automatic" in place. MyZmanim is a small link on Fridays only. Before Chanukah: "Chanukah starts tomorrow night" / "in N days"; 8th day: "Chanukah ends tonight". No emoji.
    - Texts: no boxes; a ~40rem reading column; a small brass flame opens each section; subtitles are italic brass rubrics; Hebrew right-aligned at line-height 1.8 with `text-wrap: pretty`; transliteration (italic Wax) and English (Ash) sit directly under each Hebrew paragraph, with more space between paragraphs than within them.
    - Text options: a small round "Aא" button (aria-label "Nusach and languages", with a "Nusach & languages" label beside it on the first screen and on hover/focus) opens a non-modal panel above it: no backdrop or focus trap, the page scrolls and reflows behind it, ✕ / Esc / the button close it, focus goes to the chosen nusach and back to the button. Nusachim are radio rows (two columns on phones), languages checkbox rows with a live sample in their own style.
    - Toasts are a small Dusk pill above the button; the dev date chip is quiet with a brass dot when simulated. City search ranks Hebcal's communities, then our extras, then time-zone cities, then regional zones (New York before New Salem).
    - Bundle: 718 KB raw / 244 KB gzip JS (from 772 / 258): Drawer, Dialog, Chip, Switch and List went.
- [ ] **Menorah and dreidel art.** The current SVGs read as hand-drawn, and tilting the menorah reveals that it's flat 2D. Options:
    - real 3D: a small three.js / `<model-viewer>` scene with a glTF menorah (brass PBR material, emissive flames, bloom), lazy-loaded with the 2D SVG as fallback/poster; mind the bundle size and battery
    - pseudo-3D: layered SVG/CSS with parallax depth per layer (branches, candles, flames, base on separate planes), so the tilt reveals depth without WebGL
    - professionally drawn illustration (commissioned or licensed) in a consistent style, with the tilt toned down to a subtle parallax
    - Whatever we choose: keep the halachic lighting order, flicker, reduced-motion support and the Chabad straight-branch variant.
- [ ] Dreidel: match whatever art direction the menorah takes (3D spin would be fun if we go the three.js route).

## Other minor

- [x] the text selection background colour is too close to the text colour and makes it unreadable when selected – might not apply anymore after we adopt material design (Dec 2026: dark text on brass, in the theme's CssBaseline overrides)
- [x] let's move the "The transliterations and translations are new" caveat to somewhere at the bottom, not in the middle between other things, and only display it if the user has the problematic thing selected/displayed. (Dec 2026: now a footnote under the credits, only when transliteration or English is shown, naming just what's shown)
