import * as satellite from "satellite.js";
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
import { blackBodyTemperatureToRgb } from "./blackBodyTemperatureToRgb";
import { bMinusVToTemperatureKelvin } from "./bMinusVToTemperatureKelvin";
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

  /** The root Object3D of the celestial sphere. */
  const root = new Points(geometry, material);

  return {
    root,
    update: () => {
      const observerGd = store.get(observerGdAtom);
      const nowDate = store.get(timeAtom);

      // Rotate from equatorial coordinates (RA/Dec) into local horizon
      // coordinates for this observer and time.
      const localSiderealTime =
        satellite.gstime(nowDate) + observerGd.longitude;

      root.rotation.set(
        observerGd.latitude - Math.PI / 2,
        localSiderealTime + Math.PI,
        0,
        "XYZ",
      );
    },
  };
}
