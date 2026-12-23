// Divisions, districts and upazilas/thanas of Bangladesh, in English and Bengali.
// Data: "thikkit" (MIT, https://www.npmjs.com/package/thikkit), with a few English spellings kept as this app has always used them
// (Barishal, Bogura, Cumilla, Jashore, Khagrachhari). See src/data/NOTICE.md.
import geo from "./bd-geo.json";

export type Unit = { en: string; bn: string; type: "upazila" | "thana" };

export const DIVISION_LIST = geo.divisions as { en: string; bn: string }[];
export const DISTRICT_LIST = geo.districts as { en: string; bn: string; division: string }[];

/** division (English) → district names (English). */
export const DIVISIONS: Record<string, string[]> = Object.fromEntries(
  DIVISION_LIST.map((d) => [d.en, DISTRICT_LIST.filter((x) => x.division === d.en).map((x) => x.en)]),
);
export const DISTRICTS = DISTRICT_LIST.map((d) => d.en).sort();

const unitsByDistrict = new Map<string, Unit[]>();
for (const [district, en, bn, t] of geo.units as [string, string, string, string][]) {
  const list = unitsByDistrict.get(district) ?? [];
  list.push({ en, bn, type: t === "u" ? "upazila" : "thana" });
  unitsByDistrict.set(district, list);
}

export const unitsOf = (district: string) => unitsByDistrict.get(district) ?? [];
export const isUnitOf = (district: string, unit: string) => unitsOf(district).some((u) => u.en === unit);
/** Bengali names for showing an English-stored address to shoppers. Falls back to the English text. */
export const bnDivision = (en: string) => DIVISION_LIST.find((d) => d.en === en)?.bn ?? en;
export const bnDistrict = (en: string) => DISTRICT_LIST.find((d) => d.en === en)?.bn ?? en;
export const bnUnit = (district: string, en: string) => unitsOf(district).find((u) => u.en === en)?.bn ?? en;
export const divisionOf = (district: string) => DISTRICT_LIST.find((d) => d.en === district)?.division;

/** For the checkout form: everything the browser needs, in one small object. */
export function geoForForm() {
  return {
    divisions: DIVISION_LIST.map((d) => ({ ...d, districts: DISTRICT_LIST.filter((x) => x.division === d.en).map(({ en, bn }) => ({ en, bn })) })),
    units: Object.fromEntries([...unitsByDistrict].map(([d, list]) => [d, list.map((u) => [u.en, u.bn, u.type === "upazila" ? "u" : "t"])])),
  };
}
