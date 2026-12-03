/**
 * The texts, each stored once per distinct wording ("variant"), with each
 * nusach pointing at the variant it says. To add a transliteration or English
 * translation, give a variant `transliteration` / `english` paragraphs that
 * line up with its `hebrew` ones.
 *
 * Transliteration (all original, needs review): Sephardi/Israeli (modern
 * Hebrew) pronunciation for every nusach, following each variant's vowels.
 *   - "ch" for both ח and fricative כ (Baruch, melech, Chanukah); "k" for כּ
 *   - "tz" for צ; "v" for ב without dagesh and for ו
 *   - kamatz = "a" (except kamatz katan = "o": kodsho, kol)
 *   - "ei" for tzere + yod (Eloheinu, avoteinu); "ai" for patach + yod
 *   - final ה written as "h" after a vowel (atah, Chanukah)
 *   - apostrophe for shva na (b'mitzvotav, kid'shanu) and to keep vowels or
 *     syllables apart, mostly at an א or ע (ha'olam, la'avoteinu, l'shabe'ach)
 *   - doubled (dagesh chazak) consonants are written single (nisim, hanerot)
 *   - "Adonai" for the Name; capitals only to start a sentence and for proper
 *     nouns (Chanukah, Par'oh, Bavel)
 * Each variant's English says where it comes from.
 */

/** Note for the Temani texts we haven't been able to check yet */
const unverifiedTemani = "This text hasn't yet been checked against a Yemenite siddur.";

/** Builds a subsection, checking that `byNusach` names real variants */
function subsection<V extends string>(sub: {
  title?: string;
  firstNightOnly?: boolean;
  variants: Record<V, TextVariant>;
  byNusach?: Record<Nusach, V>;
  notes?: Partial<Record<Nusach, string>>;
  onlyFor?: Nusach[];
}): TextSubsection {
  return sub;
}

/** The text a nusach says for a subsection */
export function textFor(sub: TextSubsection, nusach: Nusach): TextVariant {
  const ids = Object.keys(sub.variants);
  const id = sub.byNusach
    ? sub.byNusach[nusach]
    : ids.length === 1
      ? ids[0]
      : undefined;
  const variant = id === undefined ? undefined : sub.variants[id];
  if (!variant) throw new Error(`No text for ${nusach} in ${ids.join(", ")}`);
  return variant;
}

const saidBy = (nusach: Nusach) => (item: { onlyFor?: Nusach[] }) =>
  !item.onlyFor || item.onlyFor.includes(nusach);

/**
 * The sections and subsections a nusach says (see `onlyFor`), leaving out any
 * section with nothing left in it
 */
export function sectionsFor(sections: ContentSection[], nusach: Nusach): ContentSection[] {
  return sections
    .filter(saidBy(nusach))
    .map((section) => ({ ...section, content: section.content.filter(saidBy(nusach)) }))
    .filter((section) => section.content.length > 0);
}

/** Whether any variant anywhere has text in `language` */
export function hasLanguage(sections: ContentSection[], language: ExtraLanguage) {
  return sections.some((section) =>
    section.content.some((sub) =>
      Object.values(sub.variants).some((v) => (v[language]?.length ?? 0) > 0)
    )
  );
}

export const content: ContentSection[] = [
  {
    title: "Menorah lighting blessings",
    subtitle: "One says these blessings before lighting the Menorah",
    content: [
      subsection({
        variants: {
          withShel: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר שֶׁל חֲנֻכָּה׃"
            ],
            transliteration: [
              "Baruch atah Adonai Eloheinu melech ha'olam, asher kid'shanu b'mitzvotav v'tzivanu l'hadlik ner shel Chanukah."
            ],
            // English: Sefaria Community Translation (CC0), lightly adapted to this wording
            english: [
              "Blessed are You, Lord our God, King of the universe, who has sanctified us with His commandments and commanded us to kindle the light of Chanukah."
            ]
          },
          withoutShel: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר חֲנֻכָּה׃"
            ],
            transliteration: [
              "Baruch atah Adonai Eloheinu melech ha'olam, asher kid'shanu b'mitzvotav v'tzivanu l'hadlik ner Chanukah."
            ],
            // English: Sefaria Community Translation (CC0), lightly adapted to this wording
            english: [
              "Blessed are You, Lord our God, King of the universe, who has sanctified us with His commandments and commanded us to kindle the Chanukah light."
            ]
          }
        },
        byNusach: {
          ashkenaz: "withShel",
          sefardi: "withoutShel",
          // Chabad follows the Ari: no "shel" (13-word bracha). Same words as Sefaria's Weekday
          // Siddur Chabad (Wikisource), which spells אֱלֹהֵינוּ in full
          chabad: "withoutShel",
          // Edot HaMizrach (per Ben Ish Chai / Kaf HaChaim / R' Ovadia Yosef); same words as Sefaria's
          // Siddur Edot HaMizrach (Shaliehsaboo Edition, CC0), which spells אֱלֹהֵינוּ in full
          edotHamizrach: "withoutShel",
          // Temani (Yemenite, Baladi) keeps "shel" per the Tiklal / Masechet Soferim
          temani: "withShel"
        },
        notes: { temani: unverifiedTemani }
      }),
      subsection({
        variants: {
          all: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם שֶׁעָשָׂה נִסִּים לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְּמַן הַזֶּה׃"
            ],
            transliteration: [
              "Baruch atah Adonai Eloheinu melech ha'olam, she'asah nisim la'avoteinu bayamim hahem baz'man hazeh."
            ],
            // English: Sefaria Community Translation (CC0), lightly adapted to this wording
            english: [
              "Blessed are You, Lord our God, King of the universe, who performed miracles for our ancestors in those days, at this season."
            ]
          },
          chabad: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם שֶׁעָשָׂה נִסִּים לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בִּזְּמַן הַזֶּה׃"
            ],
            transliteration: [
              "Baruch atah Adonai Eloheinu melech ha'olam, she'asah nisim la'avoteinu bayamim hahem biz'man hazeh."
            ],
            // English: Sefaria Community Translation (CC0), lightly adapted to this wording
            english: [
              "Blessed are You, Lord our God, King of the universe, who performed miracles for our ancestors in those days, at this season."
            ]
          }
        },
        byNusach: {
          ashkenaz: "all",
          sefardi: "all",
          // Chabad says בִּזְּמַן (chirik), as in Sefaria's Weekday Siddur Chabad (Wikisource)
          chabad: "chabad",
          edotHamizrach: "all",
          temani: "all"
        }
      }),
      subsection({
        title: "This blessing is only said on the first night you light:",
        firstNightOnly: true,
        variants: {
          all: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם שֶׁהֶחֱיָנוּ וְקִיְּמָנוּ וְהִגִּיעָנוּ לַזְּמַן הַזֶּה׃"
            ],
            transliteration: [
              "Baruch atah Adonai Eloheinu melech ha'olam, shehecheyanu v'kiy'manu v'higi'anu laz'man hazeh."
            ],
            // English: Sefaria Community Translation (CC0)
            english: [
              "Blessed are You, Lord our God, King of the universe, who has kept us alive, sustained us, and brought us to this season."
            ]
          },
          chabad: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם שֶׁהֶחֱיָנוּ וְקִיְּמָנוּ וְהִגִּיעָנוּ לִזְּמַן הַזֶּה׃"
            ],
            transliteration: [
              "Baruch atah Adonai Eloheinu melech ha'olam, shehecheyanu v'kiy'manu v'higi'anu liz'man hazeh."
            ],
            // English: Sefaria Community Translation (CC0)
            english: [
              "Blessed are You, Lord our God, King of the universe, who has kept us alive, sustained us, and brought us to this season."
            ]
          }
        },
        byNusach: {
          ashkenaz: "all",
          sefardi: "all",
          // Chabad says לִזְּמַן (chirik), as in Sefaria's Weekday Siddur Chabad (Wikisource)
          chabad: "chabad",
          edotHamizrach: "all",
          temani: "all"
        }
      })
    ]
  },
  {
    title: "Hanerot Halalu",
    subtitle: "After lighting one says this",
    content: [
      subsection({
        variants: {
          ashkenaz: {
            hebrew: [
              "הַנֵּרוֹת הַלָּלוּ אָֽנוּ מַדְלִיקִין, עַל הַנִּסִּים וְעַל הַנִּפְלָאוֹת (וְעַל הַתְּשׁוּעוֹת וְעַל הַמִּלְחָמוֹת), שֶׁעָשִׂיתָ לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִים.",
              'וְכָל שְמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵן, וְאֵין לָנוּ רְשׁוּת לְהִשְׁתַּמֵּשׁ בָּהֵן, אֶלָּא לִרְאוֹתָן בִּלְבָד, כְּדֵי לְהוֹדוֹת וּלְהַלֵל לְשִׁמְךָ הַגָּדוֹל (י"ג: לִשְמֶךָ), עַל נִסֶּיךָ וְעַל נִפְלְאוֹתֶיךָ וְעַל יְשׁוּעָתֶךָ׃'
            ],
            transliteration: [
              "Hanerot halalu anu madlikin, al hanisim v'al hanifla'ot (v'al hat'shu'ot v'al hamilchamot), she'asita la'avoteinu bayamim hahem bazman hazeh, al y'dei kohanecha hak'doshim.",
              "V'chol sh'monat y'mei Chanukah, hanerot halalu kodesh hen, v'ein lanu r'shut l'hishtamesh bahen, ela lir'otan bilvad, k'dei l'hodot ul'halel l'shimcha hagadol (some say: lishmecha), al nisecha v'al nifl'otecha v'al y'shu'atecha."
            ],
            // English: based on Singer 1915 (PD), modernised and expanded to match
            // this wording; the additions are original. Needs review
            english: [
              "We kindle these lights on account of the miracles and the wonders (and the deliverances and the battles) which You performed for our ancestors in those days, at this season, by means of Your holy priests.",
              "During all the eight days of Chanukah these lights are sacred, and we are not permitted to make any use of them, but only to look at them, in order to give thanks and praise to Your great name (some say: to Your name) for Your miracles, for Your wonders and for Your salvation."
            ]
          },
          sefardi: {
            hebrew: [
              "הַנֵּרוֹת הַלָּלוּ אָנַֽחְנוּ מַדְלִיקִים, עַל הַנִּסִּים וְעַל הָפּוּרְקָן וְעַל הָגְּבוּרוֹת וְעַל הַתְּשׁוּעוֹת וְעַל הַנִּפְלָאוֹת וְעַל הַנֶחָמוֹת, שֶׁעָשִׂיתָ לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִים.",
              "וְכָל שְמוֹנַת יְמֵי הָחֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם, וְאֵין לָנוּ רְשׁוּת לְהִשְׁתַּמֵּשׁ בָּהֵם, אֶלָּא לִרְאוֹתָם בִּלְבָד, כְּדֵי לְהוֹדוֹת לִשְמֶךָ, עַל נִסֶּיךָ וְעַל נִפְלְאוֹתֶיךָ וְעַל יְשׁוּעוֹתֶיךָ׃"
            ],
            transliteration: [
              "Hanerot halalu anachnu madlikim, al hanisim v'al hapurkan v'al hag'vurot v'al hat'shu'ot v'al hanifla'ot v'al hanechamot, she'asita la'avoteinu bayamim hahem bazman hazeh, al y'dei kohanecha hak'doshim.",
              "V'chol sh'monat y'mei haChanukah, hanerot halalu kodesh hem, v'ein lanu r'shut l'hishtamesh bahem, ela lir'otam bilvad, k'dei l'hodot lishmecha, al nisecha v'al nifl'otecha v'al y'shu'otecha."
            ],
            // English: Original translation, needs review
            english: [
              "We kindle these lights for the miracles, for the redemption, for the mighty deeds, for the deliverances, for the wonders and for the consolations which You performed for our ancestors in those days, at this season, through Your holy priests.",
              "Throughout the eight days of Chanukah these lights are holy, and we are not permitted to make use of them, but only to look at them, in order to give thanks to Your name for Your miracles, for Your wonders and for Your acts of salvation."
            ]
          },
          // Chabad: order teshuot → nissim → niflaot. Hebrew word for word from Sefaria's Weekday
          // Siddur Chabad (Wikisource text of the Alter Rebbe's siddur), split into two paragraphs.
          // Chabad.org blocks automated fetching, so not checked against it
          chabad: {
            hebrew: [
              "הַנֵּרוֹת הַלָּלוּ אָנוּ מַדְלִיקִין, עַל הַתְּשׁוּעוֹת, וְעַל הַנִּסִּים, וְעַל הַנִּפְלָאוֹת, שֶׁעָשִֽׂיתָ לַאֲבוֹתֵֽינוּ בַּיָּמִים הָהֵם בִּזְּמַן הַזֶּה, עַל־יְדֵי כֹּהֲנֶֽיךָ הַקְּדוֹשִׁים.",
              "וְכָל־שְׁמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹֽדֶשׁ הֵם, וְאֵין לָֽנוּ רְשׁוּת לְהִשְׁתַּמֵּשׁ בָּהֶן, אֶלָּא לִרְאוֹתָן בִּלְבָד, כְּדֵי לְהוֹדוֹת וּלְהַלֵּל לְשִׁמְךָ הַגָּדוֹל, עַל נִסֶּֽיךָ וְעַל נִפְלְאוֹתֶֽיךָ וְעַל יְשׁוּעוֹתֶֽךָ:"
            ],
            transliteration: [
              "Hanerot halalu anu madlikin, al hat'shu'ot, v'al hanisim, v'al hanifla'ot, she'asita la'avoteinu bayamim hahem bizman hazeh, al y'dei kohanecha hak'doshim.",
              "V'chol sh'monat y'mei Chanukah, hanerot halalu kodesh hem, v'ein lanu r'shut l'hishtamesh bahen, ela lir'otan bilvad, k'dei l'hodot ul'halel l'shimcha hagadol, al nisecha v'al nifl'otecha v'al y'shu'otecha."
            ],
            // English: Original translation, needs review
            english: [
              "We kindle these lights for the deliverances, for the miracles and for the wonders which You performed for our ancestors in those days, at this season, through Your holy priests.",
              "Throughout the eight days of Chanukah these lights are holy, and we are not permitted to make use of them, but only to look at them, in order to give thanks and praise to Your great name for Your miracles, for Your wonders and for Your acts of salvation."
            ]
          },
          // Edot HaMizrach: compact form (Ben Ish Chai / Kaf HaChaim). Hebrew word for word from
          // Sefaria, Siddur Edot HaMizrach (Shaliehsaboo Edition, CC0), split into two paragraphs
          edotHamizrach: {
            hebrew: [
              "הַנֵּרוֹת הַלָּלוּ אֲנַחְנוּ מַדְלִיקִין עַל הַנִּסִּים, וְעַל הַתְּשׁוּעוֹת, וְעַל הַנִּפְלָאוֹת, שֶׁעָשִׂיתָ לַאֲבוֹתֵֽינוּ עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִׁים.",
              "וְכָל־שְׁמוֹנַת יְמֵי חֲנֻכָּה הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ, וְאֵין לָנוּ רְשׁוּת לְהִשְׁתַּמֵּשׁ בָּהֶם, אֶלָּא לִרְאוֹתָם בִּלְבָד כְּדֵי לְהוֹדוֹת לִשְׁמֶךָ עַל נִסֶּיךָ נִפְלְאוֹתֶיךָ וִישׁוּעוֹתֶיךָ:"
            ],
            transliteration: [
              "Hanerot halalu anachnu madlikin al hanisim, v'al hat'shu'ot, v'al hanifla'ot, she'asita la'avoteinu al y'dei kohanecha hak'doshim.",
              "V'chol sh'monat y'mei Chanukah hanerot halalu kodesh, v'ein lanu r'shut l'hishtamesh bahem, ela lir'otam bilvad k'dei l'hodot lishmecha al nisecha nifl'otecha vishu'otecha."
            ],
            // English: Original translation, needs review
            english: [
              "We kindle these lights for the miracles, for the deliverances and for the wonders which You performed for our ancestors through Your holy priests.",
              "Throughout the eight days of Chanukah these lights are holy, and we are not permitted to make use of them, but only to look at them, in order to give thanks to Your name for Your miracles, Your wonders and Your acts of salvation."
            ]
          },
          // Temani (Yemenite, Baladi) per the Maharitz Tiklal
          temani: {
            hebrew: [
              "הַנֵּרוֹת הַלָּלוּ אָנוּ מַדְלִיקִין, עַל הַתְּשׁוּעוֹת וְעַל הַנִּסִּים וְעַל הַנִּפְלָאוֹת, שֶׁעָשִׂיתָ עִם אֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִׁים.",
              "וְכָל שְׁמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם, וְאֵין לָנוּ רְשׁוּת לְהִשׁתַּמֵשׁ בָּהֵם, אֶלָּא לִרְאוֹתָן בִּלְבָד, כְּדֵי לְהוֹדוֹת לְשִׁמְךָ, עַל נִפְלָאוֹתֶיךָ וְעַל נִסֶּיךָ וְעַל יְשׁוּעָתֶךָ."
            ],
            transliteration: [
              "Hanerot halalu anu madlikin, al hat'shu'ot v'al hanisim v'al hanifla'ot, she'asita im avoteinu bayamim hahem bazman hazeh, al y'dei kohanecha hak'doshim.",
              "V'chol sh'monat y'mei Chanukah, hanerot halalu kodesh hem, v'ein lanu r'shut l'hishtamesh bahem, ela lir'otan bilvad, k'dei l'hodot l'shimcha, al nifla'otecha v'al nisecha v'al y'shu'atecha."
            ],
            // English: Original translation, needs review
            english: [
              "We kindle these lights for the deliverances, for the miracles and for the wonders which You performed with our ancestors in those days, at this season, through Your holy priests.",
              "Throughout the eight days of Chanukah these lights are holy, and we are not permitted to make use of them, but only to look at them, in order to give thanks to Your name for Your wonders, for Your miracles and for Your salvation."
            ]
          }
        },
        byNusach: {
          ashkenaz: "ashkenaz",
          sefardi: "sefardi",
          chabad: "chabad",
          edotHamizrach: "edotHamizrach",
          temani: "temani"
        },
        notes: { temani: unverifiedTemani }
      })
    ]
  },
  {
    title: "Mizmor Shir Chanukat HaBayit",
    subtitle: "Psalm 30, said after lighting",
    onlyFor: ["sefardi", "edotHamizrach"],
    content: [
      subsection({
        variants: {
          // Hebrew: Sefaria, Siddur Edot HaMizrach (Shaliehsaboo Edition, CC0), Hanukkah, Menorah
          // Lighting, which has the whole psalm. Cantillation, paseq and the inline verse
          // reference removed; ketiv/qere מיורדי [מִיָּֽרְדִי] given as the qere; qamatz katan
          // (U+05C7) written as a plain kamatz, as most siddurim print it. One paragraph per verse
          all: {
            hebrew: [
              "מִזְמוֹר שִׁיר־חֲנֻכַּת הַבַּיִת לְדָוִֽד׃",
              "אֲרוֹמִמְךָ יְהֹוָה כִּי דִלִּיתָנִי וְלֹֽא־שִׂמַּחְתָּ אֹיְבַי לִֽי׃",
              "יְהֹוָה אֱלֹהָי שִׁוַּעְתִּי אֵלֶיךָ וַתִּרְפָּאֵֽנִי׃",
              "יְֽהֹוָה הֶעֱלִיתָ מִן־שְׁאוֹל נַפְשִׁי חִיִּיתַנִי מִיָּֽרְדִי־בֽוֹר׃",
              "זַמְּרוּ לַיהֹוָה חֲסִידָיו וְהוֹדוּ לְזֵכֶר קָדְשֽׁוֹ׃",
              "כִּי רֶגַע בְּאַפּוֹ חַיִּים בִּרְצוֹנוֹ בָּעֶרֶב יָלִין בֶּכִי וְלַבֹּקֶר רִנָּֽה׃",
              "וַאֲנִי אָמַרְתִּי בְשַׁלְוִי בַּל־אֶמּוֹט לְעוֹלָֽם׃",
              "יְֽהֹוָה בִּרְצוֹנְךָ הֶעֱמַדְתָּה לְֽהַרְרִי עֹז הִסְתַּרְתָּ פָנֶיךָ הָיִיתִי נִבְהָֽל׃",
              "אֵלֶיךָ יְהֹוָה אֶקְרָא וְאֶל־אֲדֹנָי אֶתְחַנָּֽן׃",
              "מַה־בֶּצַע בְּדָמִי בְּרִדְתִּי אֶל שָׁחַת הֲיוֹדְךָ עָפָר הֲיַגִּיד אֲמִתֶּֽךָ׃",
              "שְׁמַע־יְהֹוָה וְחָנֵּנִי יְהֹוָה הֱֽיֵה־עֹזֵר לִֽי׃",
              "הָפַכְתָּ מִסְפְּדִי לְמָחוֹל לִי פִּתַּחְתָּ שַׂקִּי וַֽתְּאַזְּרֵנִי שִׂמְחָֽה׃",
              "לְמַעַן יְזַמֶּרְךָ כָבוֹד וְלֹא יִדֹּם יְהֹוָה אֱלֹהַי לְעוֹלָם אוֹדֶֽךָּ׃"
            ],
            // Transliteration: original, needs review. Reads the source's kamatz katan as "o"
            // (miyordi, kodsho, v'choneni)
            transliteration: [
              "Mizmor shir chanukat habayit l'David.",
              "Aromimcha Adonai ki dilitani, v'lo simachta oy'vai li.",
              "Adonai Elohai, shiva'ti elecha vatirpa'eni.",
              "Adonai, he'elita min sh'ol nafshi, chiyitani miyordi vor.",
              "Zam'ru ladonai chasidav, v'hodu l'zecher kodsho.",
              "Ki rega b'apo, chayim birtzono; ba'erev yalin bechi, v'laboker rinah.",
              "Va'ani amarti v'shalvi, bal emot l'olam.",
              "Adonai, birtzon'cha he'emadtah l'har'ri oz; histarta fanecha, hayiti nivhal.",
              "Elecha Adonai ekra, v'el Adonai etchanan.",
              "Mah betza b'dami, b'ridti el shachat; hayod'cha afar, hayagid amitecha?",
              "Sh'ma Adonai v'choneni, Adonai heyeh ozer li.",
              "Hafachta misp'di l'machol li, pitachta saki, vat'az'reni simchah.",
              "L'ma'an y'zamercha chavod v'lo yidom, Adonai Elohai l'olam odeka."
            ],
            // English: JPS 1917 (PD, "The Holy Scriptures: A New Translation", via Sefaria),
            // modernised (thee/thou -> You, unto -> to) and lightly revised as for Maoz Tzur
            english: [
              "A Psalm; a Song at the Dedication of the House; of David.",
              "I will extol You, O Lord, for You have raised me up, and have not let my enemies rejoice over me.",
              "O Lord my God, I cried to You, and You healed me;",
              "O Lord, You brought up my soul from the netherworld; You kept me alive, that I should not go down to the pit.",
              "Sing praise to the Lord, O you His godly ones, and give thanks to His holy name.",
              "For His anger is but for a moment, His favour is for a lifetime; weeping may tarry for the night, but joy comes in the morning.",
              "Now I had said in my security: 'I shall never be moved.'",
              "You had established, O Lord, in Your favour my mountain as a stronghold; You hid Your face, I was afraid.",
              "To You, O Lord, did I call, and to the Lord I made supplication:",
              "'What profit is there in my blood, when I go down to the pit? Shall the dust praise You? Shall it declare Your truth?",
              "Hear, O Lord, and be gracious to me; Lord, be my helper.'",
              "You turned my mourning into dancing for me; You loosed my sackcloth, and girded me with gladness;",
              "So that my glory may sing praise to You, and not be silent; O Lord my God, I will give thanks to You for ever."
            ]
          }
        }
      })
    ]
  },
  {
    title: "Maoz Tzur",
    subtitle: "This is sung after the lighting of the Menorah",
    content: [
      subsection({
        variants: {
          all: {
            hebrew: [
              "מָעוֹז צוּר יְשׁוּעָתִי, לְךָ נָאֶה לְשַׁבֵּחַ תִּכּוֹן בֵּית תְּפִלָּתִי, וְשָׁם תּוֹדָה נְזַבֵּחַ. לְעֵת תָּכִין מַטְבֵּחַ מִצָּר הַמְנַבֵּחַ. אָז אֶגְמוֹר בְּשִׁיר מִזְמוֹר חֲנֻכַּת הַמִּזְבֵּחַ",
              "רָעוֹת שָׂבְעָה נַפְשִׁי, בְּיָגוֹן כֹּחִי כָּלָה חַיַּי מֵרְרוּ בְקֹשִׁי, בְּשִׁעְבּוּד מַלְכוּת עֶגְלָה וּבְיָדוֹ הַגְּדוֹלָה הוֹצִיא אֶת הַסְּגֻלָּה חֵיל פַּרְעֹה וְכָל זַרְעוֹ יָרְדוּ כְּאֶבֶן בִּמְצוּלָה",
              "דְּבִיר קָדְשׁוֹ הֱבִיאַנִי, וְגַם שָׁם לֹא שָׁקַטְתִּי וּבָא נוֹגֵשׂ וְהִגְלַנִי, כִּי זָרִים עָבַדְתִּי וְיֵין רַעַל מָסַכְתִּי, כִּמְעַט שֶׁעָבַרְתִּי קֵץ בָּבֶל זְרֻבָּבֶל, לְקֵץ שִׁבְעִים נוֹשַׁעְתִּי",
              "כְּרוֹת קוֹמַת בְּרוֹשׁ בִּקֵּשׁ, אֲגָגִי בֶּן הַמְּדָתָא וְנִהְיָתָה לוֹ לְפַח וּלְמוֹקֵשׁ, וְגַאֲוָתוֹ נִשְׁבָּתָה רֹאשׁ יְמִינִי נִשֵּׂאתָ, וְאוֹיֵב שְׁמוֹ מָחִיתָ רֹב בָּנָיו וְקִנְיָנָיו עַל הָעֵץ תָּלִיתָ",
              "יְוָנִים נִקְבְּצוּ עָלַי, אֲזַי בִּימֵי חַשְׁמַנִּים וּפָרְצוּ חוֹמוֹת מִגְדָּלַי, וְטִמְּאוּ כָּל הַשְּׁמָנִים וּמִנּוֹתַר קַנְקַנִּים נַעֲשָׂה נֵס לַשּׁוֹשַׁנִּים בְּנֵי בִינָה יְמֵי שְׁמוֹנָה קָבְעוּ שִׁיר וּרְנָנִים",
              "חֲשׂוֹף זְרוֹעַ קָדְשֶׁךָ וְקָרֵב קֵץ הַיְשׁוּעָה נְקֹם נִקְמַת עֲבָדֶיךָ מֵאֻמָּה הָרְשָׁעָה כִּי אָרְכָה הַשָּׁעָה וְאֵין קֵץ לִימֵי הָרָעָה דְּחֵה אַדְמוֹן בְּצֵל צַלְמוֹן הָקֵם לָנוּ רוֹעִים שִׁבְעָה"
            ],
            transliteration: [
              "Ma'oz tzur y'shu'ati, l'cha na'eh l'shabe'ach, tikon beit t'filati, v'sham todah n'zabe'ach. L'et tachin matbe'ach mitzar ham'nabe'ach, az egmor b'shir mizmor chanukat hamizbe'ach.",
              "Ra'ot sav'ah nafshi, b'yagon kochi kalah, chayai mer'ru v'koshi, b'shi'bud malchut eglah. Uv'yado hag'dolah hotzi et has'gulah, cheil Par'oh v'chol zar'o yar'du k'even bimtzulah.",
              "D'vir kodsho hevi'ani, v'gam sham lo shakatti, uva noges v'higlani, ki zarim avadti. V'yein ra'al masachti, kim'at she'avarti, ketz Bavel Z'rubavel, l'ketz shiv'im nosha'ti.",
              "K'rot komat b'rosh bikesh Agagi ben Ham'data, v'nihyatah lo l'fach ul'mokesh, v'ga'avato nishbatah. Rosh Y'mini nisata, v'oyev sh'mo machita, rov banav v'kinyanav al ha'etz talita.",
              "Y'vanim nikb'tzu alai, azai bimei Chashmanim, ufar'tzu chomot migdalai, v'tim'u kol hash'manim. Uminotar kankanim na'asah nes lashoshanim, b'nei vinah y'mei sh'monah kav'u shir ur'nanim.",
              "Chasof z'ro'a kodshecha v'karev ketz hay'shu'ah, n'kom nikmat avadecha me'umah har'sha'ah. Ki ar'chah hasha'ah v'ein ketz limei hara'ah, d'cheh Admon b'tzel Tzalmon, hakem lanu ro'im shiv'ah."
            ],
            // English: Stanzas 1-5: Singer 1915 (PD, via Sefaria), modernised (thee/thou -> You)
            // and lightly revised. Stanza 6 (not in Singer): lightly reworded from the Sefaria
            // Community Translation (CC0).
            english: [
              "O Fortress, Rock of my salvation, unto You it is fitting to give praise: let my house of prayer be restored, and there I will offer You thanksgiving, when You shall have prepared a slaughter of the blaspheming foe; then I will complete with song and psalm the dedication of the altar.",
              "My soul was sated with troubles, my strength was spent with sorrow; they embittered my life with hardship under the yoke of Egypt (\"the kingdom of the heifer\"), but with His great hand He brought forth His treasured people, while Pharaoh's host and all his offspring sank like a stone into the deep.",
              "He brought me to His holy sanctuary, yet there too I found no rest, for the oppressor came and exiled me, because I had served strange gods and had to quaff the wine of bewilderment; I had all but perished, when Babylon came to its end; through Zerubbabel, at the end of seventy years, I was saved.",
              "The Agagite, son of Hammedatha, sought to cut down the lofty fir tree (Mordecai), but it became a snare and a trap for him, and his arrogance was brought to an end. You raised up the head of the Benjamite, and blotted out the name of the enemy; his many sons and his possessions You hanged upon the gallows.",
              "The Greeks gathered against me in the days of the Hasmoneans; they broke down the walls of my towers and defiled all the oils; but from the last remaining flask a miracle was wrought for the lilies (Israel), and the people of understanding established eight days for song and joyful praise.",
              "Bare Your holy arm and bring near the time of salvation; avenge Your servants on the wicked nation. For the hour has grown long, and there is no end to the days of evil; thrust the Red One into the shadow of Tzalmon, and raise up for us the seven shepherds."
            ]
          }
        }
      })
    ]
  }
];
