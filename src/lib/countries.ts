/** ISO 3166-1 alpha-2 codes offered as nationality. */
export const COUNTRY_CODES: readonly string[] = (
  "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR " +
  "CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HN HR HT HU ID IE IL " +
  "IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN " +
  "MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG " +
  "SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW"
).split(" ");

/** True for a nationality the site accepts. */
export function isCountryCode(value: string): boolean {
  return COUNTRY_CODES.includes(value);
}

export type Country = { code: string; name: string };

/** Countries with Portuguese names, Brazil first and the rest in alphabetical order. */
export function listCountries(): Country[] {
  const names = new Intl.DisplayNames(["pt-BR"], { type: "region" });
  const all = COUNTRY_CODES.map((code) => ({ code, name: names.of(code) ?? code }));
  const rest = all.filter((c) => c.code !== "BR").toSorted((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  return [...all.filter((c) => c.code === "BR"), ...rest];
}
