export const pluralise = (n: number) => (n === 1 ? "" : "s");

export function isNusach(name: Nusach | string | undefined): name is Nusach {
  const nusachim: Nusach[] = [
    "ashkenaz",
    "sefardi",
    "chabad",
    "edotHamizrach",
    "temani",
  ];
  return nusachim.includes(name as Nusach);
}
