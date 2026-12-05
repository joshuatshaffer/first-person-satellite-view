import type { RGB } from "three";

/** Converts black-body temperature in Kelvin to normalized RGB (0..1).
 *
 * This algorithm was created by Tanner Helland.
 * https://tannerhelland.com/2012/09/18/convert-temperature-rgb-algorithm-code.html
 */
export function blackBodyTemperatureToRgb(temperatureKelvin: number): RGB {
  const temp = temperatureKelvin / 100;

  const red =
    temp <= 66 ? 255 : 329.698727446 * Math.max(0, temp - 60) ** -0.1332047592;

  const green =
    temp <= 66
      ? 99.4708025861 * Math.log(Math.max(temp, 1)) - 161.1195681661
      : 288.1221695283 * Math.max(0, temp - 60) ** -0.0755148492;

  const blue =
    temp >= 66
      ? 255
      : temp <= 19
        ? 0
        : 138.5177312231 * Math.log(temp - 10) - 305.0447927307;

  return {
    r: clampByte(red) / 255,
    g: clampByte(green) / 255,
    b: clampByte(blue) / 255,
  };
}

function clampByte(x: number) {
  return Math.max(0, Math.min(255, x));
}
