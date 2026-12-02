/**
 * The texts, each stored once per distinct wording ("variant"), with each
 * nusach pointing at the variant it says. To add a transliteration or English
 * translation, give a variant `transliteration` / `english` paragraphs that
 * line up with its `hebrew` ones.
 */

/** Builds a subsection, checking that `byNusach` names real variants */
function subsection<V extends string>(sub: {
  title?: string;
  firstNightOnly?: boolean;
  variants: Record<V, TextVariant>;
  byNusach?: Record<Nusach, V>;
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
    title: "Menorah Lighting Blessings",
    subtitle: "One says these blessings before lighting the Menorah",
    content: [
      subsection({
        variants: {
          withShel: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר שֶׁל חֲנֻכָּה׃"
            ]
          },
          withoutShel: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם אֲשֶׁר קִדְּשָׁנוּ בְּמִצְוֹתָיו וְצִוָּנוּ לְהַדְלִיק נֵר חֲנֻכָּה׃"
            ]
          }
        },
        byNusach: {
          ashkenaz: "withShel",
          sefardi: "withoutShel",
          // Chabad follows the Ari: no "shel" (13-word bracha) — Siddur Torah Or / Chabad.org
          chabad: "withoutShel",
          // Edot HaMizrach (per Ben Ish Chai / Kaf HaChaim / R' Ovadia Yosef)
          edotHamizrach: "withoutShel",
          // Temani (Yemenite, Baladi) keeps "shel" per the Tiklal / Masechet Soferim
          temani: "withShel"
        }
      }),
      subsection({
        variants: {
          all: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם שֶׁעָשָׂה נִסִּים לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְּמַן הַזֶּה׃"
            ]
          }
        }
      }),
      subsection({
        title: "This blessing is only said on the first night:",
        firstNightOnly: true,
        variants: {
          all: {
            hebrew: [
              "בָּרוּךְ אַתָּה יְיָ אֱלֹהֵנוּ מֶלֶךְ הָעוֹלָם שֶׁהֶחֱיָנוּ וְקִיְּמָנוּ וְהִגִּיעָנוּ לַזְּמַן הַזֶּה׃"
            ]
          }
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
            ]
          },
          sefardi: {
            hebrew: [
              "הַנֵּרוֹת הַלָּלוּ אָנַֽחְנוּ מַדְלִיקִים, עַל הַנִּסִּים וְעַל הָפּוּרְקָן וְעַל הָגְּבוּרוֹת וְעַל הַתְּשׁוּעוֹת וְעַל הַנִּפְלָאוֹת וְעַל הַנֶחָמוֹת, שֶׁעָשִׂיתָ לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִים.",
              "וְכָל שְמוֹנַת יְמֵי הָחֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם, וְאֵין לָנוּ רְשׁוּת לְהִשְׁתַּמֵּשׁ בָּהֵם, אֶלָּא לִרְאוֹתָם בִּלְבָד, כְּדֵי לְהוֹדוֹת לִשְמֶךָ, עַל נִסֶּיךָ וְעַל נִפְלְאוֹתֶיךָ וְעַל יְשׁוּעוֹתֶיךָ׃"
            ]
          },
          // Chabad (Siddur Torah Or / Chabad.org): order teshuot → nissim → niflaot
          chabad: {
            hebrew: [
              "הַנֵּרוֹת הַלָּלוּ אָנוּ מַדְלִיקִין, עַל הַתְּשׁוּעוֹת וְעַל הַנִּסִּים וְעַל הַנִּפְלָאוֹת, שֶׁעָשִׂיתָ לַאֲבוֹתֵינוּ בַּיָּמִים הָהֵם בִּזְמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִׁים.",
              "וְכָל שְׁמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם, וְאֵין לָנוּ רְשׁוּת לְהִשׁתַּמֵשׁ בָּהֵן, אֶלָּא לִרְאוֹתָן בִּלְבָד, כְּדֵי לְהוֹדוֹת וּלְהַלֵּל לְשִׁמְךָ הַגָּדוֹל, עַל נִסֶּיךָ וְעַל נִפְלָאוֹתֶיךָ וְעַל יְשׁוּעוֹתֶיךָ."
            ]
          },
          // Edot HaMizrach: compact 36-word form (Ben Ish Chai / Kaf HaChaim / Siddur Edot HaMizrach)
          edotHamizrach: {
            hebrew: [
              "הַנֵּרוֹת הַלָּלוּ אֲנַחְנוּ מַדְלִיקִין, עַל הַנִּסִּים וְעַל הַתְּשׁוּעוֹת וְעַל הַנִּפְלָאוֹת, שֶׁעָשִׂיתָ לַאֲבוֹתֵינוּ עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִׁים.",
              "וְכָל שְׁמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ, וְאֵין לָנוּ רְשׁוּת לְהִשׁתַּמֵשׁ בָּהֵם, אֶלָּא לִרְאוֹתָם בִּלְבָד, כְּדֵי לְהוֹדוֹת לְשִׁמְךָ, עַל נִסֶּיךָ נִפְלָאוֹתֶיךָ וּתְשׁוּעוֹתֶיךָ."
            ]
          },
          // Temani (Yemenite, Baladi) per the Maharitz Tiklal
          temani: {
            hebrew: [
              "הַנֵּרוֹת הַלָּלוּ אָנוּ מַדְלִיקִין, עַל הַתְּשׁוּעוֹת וְעַל הַנִּסִּים וְעַל הַנִּפְלָאוֹת, שֶׁעָשִׂיתָ עִם אֲבוֹתֵינוּ בַּיָּמִים הָהֵם בַּזְמַן הַזֶּה, עַל יְדֵי כֹּהֲנֶיךָ הַקְּדוֹשִׁים.",
              "וְכָל שְׁמוֹנַת יְמֵי חֲנֻכָּה, הַנֵּרוֹת הַלָּלוּ קֹדֶשׁ הֵם, וְאֵין לָנוּ רְשׁוּת לְהִשׁתַּמֵשׁ בָּהֵם, אֶלָּא לִרְאוֹתָן בִּלְבָד, כְּדֵי לְהוֹדוֹת לְשִׁמְךָ, עַל נִפְלָאוֹתֶיךָ וְעַל נִסֶּיךָ וְעַל יְשׁוּעָתֶךָ."
            ]
          }
        },
        byNusach: {
          ashkenaz: "ashkenaz",
          sefardi: "sefardi",
          chabad: "chabad",
          edotHamizrach: "edotHamizrach",
          temani: "temani"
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
            ]
          }
        }
      })
    ]
  }
];
