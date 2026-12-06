import * as satellite from "satellite.js";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
} from "three";

import { nowDateAtom } from "../clock";
import { Store } from "../jotai-types";
import { lookAnglesToPosition } from "../lookAnglesToPosition";
import { degToRad } from "../rotations";
import { radii } from "../scenePositions";
import { observerGdAtom, starBrightnessAtom } from "../settings";
import { atomToUniform } from "./atomToUniform";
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
  return degToRad(totalDegrees);
}

export function makeStarBackground(store: Store) {
  // Make a sphere of points for the stars.

  const positions: number[] = [];
  const colors: number[] = [];
  const visualMagnitudes: number[] = [];

  for (const star of stars) {
    if (star.visualMagnitude === undefined) {
      continue;
    }

    const position = lookAnglesToPosition(
      { azimuth: -raToRadians(star), elevation: decToRadians(star) },
      radii.star,
    );

    const color =
      star.bMinusV === undefined
        ? { r: 1, g: 1, b: 1 }
        : blackBodyTemperatureToRgb(bMinusVToTemperatureKelvin(star.bMinusV));

    positions.push(position.x, position.y, position.z);
    colors.push(color.r, color.g, color.b);
    visualMagnitudes.push(star.visualMagnitude);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute(
    "visualMagnitude",
    new Float32BufferAttribute(visualMagnitudes, 1),
  );

  const starBrightness = atomToUniform(store, starBrightnessAtom);

  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader,
    uniforms: {
      starBrightness: starBrightness.uniform,
    },
  });

  /** The root Object3D of the celestial sphere. */
  const root = new Points(geometry, material);

  return {
    root,
    update: () => {
      const observerGd = store.get(observerGdAtom);
      const nowDate = store.get(nowDateAtom);

      // Rotate from equatorial coordinates (RA/Dec) into local horizon
      // coordinates for this observer and time.
      const localSiderealTime =
        satellite.gstime(nowDate) + observerGd.longitude;

      root.rotation.set(
        observerGd.latitude - Math.PI / 2,
        -(localSiderealTime + Math.PI),
        0,
        "XYZ",
      );
    },
    dispose: () => {
      starBrightness.dispose();
      root.geometry.dispose();
      root.material.dispose();
    },
  };
}
