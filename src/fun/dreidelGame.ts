export type DreidelFace = "nun" | "gimmel" | "hei" | "shin";

export const DREIDEL_FACES: DreidelFace[] = ["nun", "gimmel", "hei", "shin"];

export interface DreidelOutcome {
  letter: string;
  name: string;
  /** What the spinner does with the pot */
  message: string;
}

/**
 * Dreidels in Israel have פ (Po, "here") where everyone else's have ש
 * (Sham, "there"), so Israelis get a פ.
 */
export function usesPe(timeZone: string | undefined): boolean {
  return timeZone === "Asia/Jerusalem" || timeZone === "Asia/Tel_Aviv";
}

export function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export function dreidelOutcome(face: DreidelFace, pe: boolean): DreidelOutcome {
  switch (face) {
    case "nun":
      return { letter: "נ", name: "Nun", message: "nothing. Spin again!" };
    case "gimmel":
      return { letter: "ג", name: "Gimmel", message: "take it all! 🪙" };
    case "hei":
      return { letter: "ה", name: "Hei", message: "take half." };
    case "shin":
      return pe
        ? { letter: "פ", name: "Pe", message: "put one in." }
        : { letter: "ש", name: "Shin", message: "put one in." };
  }
}

/** A fair spin; `random` is in [0, 1) like Math.random */
export function spinDreidel(random: () => number = Math.random): DreidelFace {
  const i = Math.min(Math.floor(random() * DREIDEL_FACES.length), DREIDEL_FACES.length - 1);
  return DREIDEL_FACES[i];
}
