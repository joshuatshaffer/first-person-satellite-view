import {
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
} from "three";
import { Store } from "../jotai-types";
import { lookAnglesToPosition } from "../lookAnglesToPosition";
import { radii } from "../scenePositions";
import { observerGdAtom } from "../settings";
import { timeAtom } from "../Time";
import { Star, stars } from "./convertCatalogToJson";
import fragmentShader from "./stars.fragment.glsl?raw";
import vertexShader from "./stars.vertex.glsl?raw";

/** Converts a star's right ascension (J2000) to radians. */
function raToRadians(star: Star) {
  const { hours, minutes, seconds } = star.ra.j2000;
  const totalHours = (hours ?? 0) + (minutes ?? 0) / 60 + (seconds ?? 0) / 3600;
  return (totalHours / 24) * 2 * Math.PI;
}

/** Converts a star's declination (J2000) to radians. */
function decToRadians(star: Star) {
  const { sign, degrees, arcminutes, arcseconds } = star.dec.j2000;
  const totalDegrees =
    (sign ?? 1) *
    ((degrees ?? 0) + (arcminutes ?? 0) / 60 + (arcseconds ?? 0) / 3600);
  return (totalDegrees / 180) * Math.PI;
}

const smallestVisualMagnitudeRadius = 0.5;
const largestVisualMagnitudeRadius = 4;

/** Maps visual magnitude to a circle radius, brighter stars being larger. */
function magnitudeToRadius(visualMagnitude: number | undefined) {
  if (visualMagnitude === undefined) {
    return smallestVisualMagnitudeRadius;
  }

  // Each step of 5 magnitudes corresponds to a factor of 100 in brightness;
  // approximate the perceived size falloff with an exponential curve.
  const radius = largestVisualMagnitudeRadius * 2.512 ** (-visualMagnitude / 2);
  return Math.max(
    smallestVisualMagnitudeRadius,
    Math.min(largestVisualMagnitudeRadius, radius),
  );
}

/**
 * Estimates stellar effective temperature (K) from B-V color index. Uses
 * Ballesteros' approximation for main-sequence stars.
 *
 * This is equation 14 from "New insights into black bodies" by F. J.
 * Ballesteros https://arxiv.org/abs/1201.1809
 */
function bMinusVToTemperatureKelvin(bMinusV: number) {
  return 4600 * (1 / (0.92 * bMinusV + 1.7) + 1 / (0.92 * bMinusV + 0.62));
}

/** Converts black-body temperature in Kelvin to normalized RGB (0..1).
 *
 * This algorithm was created by Tanner Helland.
 * https://tannerhelland.com/2012/09/18/convert-temperature-rgb-algorithm-code.html
 */
function blackBodyTemperatureToRgb(temperatureKelvin: number) {
  // Common empirical approximation for visible black-body color.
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

  const clampByte = (x: number) => Math.max(0, Math.min(255, x));

  return {
    r: clampByte(red) / 255,
    g: clampByte(green) / 255,
    b: clampByte(blue) / 255,
  };
}

export function makeStarBackground(store: Store) {
  // Make a sphere of points for the stars.

  const positions: number[] = [];
  const colors: number[] = [];
  const sizes: number[] = [];

  for (const star of stars) {
    const position = lookAnglesToPosition(
      { azimuth: raToRadians(star), elevation: decToRadians(star) },
      radii.star,
    );

    const temperatureKelvin =
      star.bMinusV === undefined
        ? 5772
        : bMinusVToTemperatureKelvin(star.bMinusV);

    const color = blackBodyTemperatureToRgb(temperatureKelvin);

    positions.push(position.x, position.y, position.z);
    colors.push(color.r, color.g, color.b);
    sizes.push(magnitudeToRadius(star.visualMagnitude));
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("customColor", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("size", new Float32BufferAttribute(sizes, 1));

  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader,
  });

  const points = new Points(geometry, material);

  return {
    root: points,
    update: () => {
      const observerGd = store.get(observerGdAtom);
      const nowDate = store.get(timeAtom);
      // TODO: Apply and update a rotation to the celestial sphere for the observer's position and time.
    },
  };
}
