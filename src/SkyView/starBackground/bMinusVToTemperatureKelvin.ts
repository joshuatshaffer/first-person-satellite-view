/**
 * Estimates stellar effective temperature (K) from B-V color index. Uses
 * Ballesteros' approximation for main-sequence stars.
 *
 * This is equation 14 from "New insights into black bodies" by F. J.
 * Ballesteros https://arxiv.org/abs/1201.1809
 */
export function bMinusVToTemperatureKelvin(bMinusV: number) {
  return 4600 * (1 / (0.92 * bMinusV + 1.7) + 1 / (0.92 * bMinusV + 0.62));
}
