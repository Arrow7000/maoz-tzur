type Nusach = "ashkenaz" | "sefardi" | "chabad" | "edotHamizrach" | "temani";

/** Languages that can be shown under the Hebrew */
type ExtraLanguage = "transliteration" | "english";

/**
 * One distinct wording of a text. Each array holds paragraphs; when present,
 * `transliteration` and `english` line up paragraph for paragraph with `hebrew`.
 */
interface TextVariant {
  hebrew: string[];
  transliteration?: string[];
  english?: string[];
}

interface TextSubsection {
  title?: string;
  /** Only said on the first night (Shehecheyanu) */
  firstNightOnly?: boolean;
  /** The distinct wordings of this text, by id */
  variants: Record<string, TextVariant>;
  /** Which variant each nusach says. Omitted when there is one for everyone */
  byNusach?: Record<Nusach, string>;
  /** A short caveat shown with the text for some nusachim, e.g. not yet checked */
  notes?: Partial<Record<Nusach, string>>;
  /** Only these nusachim say it; omitted when everyone does */
  onlyFor?: Nusach[];
}

interface ContentSection {
  title: string;
  subtitle: string;
  content: TextSubsection[];
  /** Only these nusachim say it; omitted when everyone does */
  onlyFor?: Nusach[];
}

type Setter<T> = (t: T) => void;

interface Option<T> {
  label: string;
  value: T;
}
