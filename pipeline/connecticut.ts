/**
 * Connecticut changed from 8 counties to 9 planning regions (Census 2022). CMS still gives each Connecticut home its old
 * SSA county code (000 to 070, which is NBER crosswalk ssa_code 07000 to 07070), while the 2020 Census file and the planning-region
 * code in `county_fips` (09110 to 09190) use the new regions. This table turns the CMS code into the old county's 5-digit
 * FIPS code (09001 to 09015, Census 2010 / FIPS 6-4), so a researcher can join to either geography.
 *
 * Names are the NBER crosswalk's `countyname_rate` for ssa_code 07000 to 07070. A test checks them against that file when it is on disk.
 */
export const CONNECTICUT_OLD_COUNTIES = {
  '000': { name: 'Fairfield', fips: '09001' },
  '010': { name: 'Hartford', fips: '09003' },
  '020': { name: 'Litchfield', fips: '09005' },
  '030': { name: 'Middlesex', fips: '09007' },
  '040': { name: 'New Haven', fips: '09009' },
  '050': { name: 'New London', fips: '09011' },
  '060': { name: 'Tolland', fips: '09013' },
  '070': { name: 'Windham', fips: '09015' },
} as const satisfies Record<string, { name: string; fips: string }>;

/**
 * The old Connecticut county FIPS for a CMS `Provider SSA County Code`, or null for any other state.
 * Throws for a Connecticut home whose code is not in the table, so a changed CMS file cannot become a silent blank.
 */
export function oldCountyFips(state: string, ssaCountyCode: string): string | null {
  if (state.trim().toUpperCase() !== 'CT') return null;
  const trimmed = ssaCountyCode.trim();
  if (!/^\d{1,3}$/.test(trimmed)) throw new Error(`Connecticut SSA county code "${ssaCountyCode}" is not one of 000 to 070`);
  const code = trimmed.padStart(3, '0');
  const county = (CONNECTICUT_OLD_COUNTIES as Record<string, { fips: string } | undefined>)[code];
  if (!county) throw new Error(`Connecticut SSA county code "${ssaCountyCode}" is not one of 000 to 070`);
  return county.fips;
}
