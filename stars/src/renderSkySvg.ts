import fs from "node:fs/promises";
import { html } from "simple-html-template-tag";

import type { Star } from "./convertCatalogToJson.js";

const width = 1920;
const height = 1080;

// Focal length of the perspective camera, in pixels. Larger values narrow the
// field of view (more zoomed in / less distortion near the edges).
const focalLength = 900;

// The direction the camera is looking, expressed as right ascension/declination.
const viewCenterRaRadians = 0;
const viewCenterDecRadians = 0;

const smallestVisualMagnitudeRadius = 0.5;
const largestVisualMagnitudeRadius = 4;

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
    (sign ?? 1) * ((degrees ?? 0) + (arcminutes ?? 0) / 60 + (arcseconds ?? 0) / 3600);
  return (totalDegrees / 180) * Math.PI;
}

/** Converts spherical (ra, dec) coordinates to a unit vector in 3D space. */
function toUnitVector(raRadians: number, decRadians: number) {
  return {
    x: Math.cos(decRadians) * Math.cos(raRadians),
    y: Math.cos(decRadians) * Math.sin(raRadians),
    z: Math.sin(decRadians),
  };
}

const viewCenter = toUnitVector(viewCenterRaRadians, viewCenterDecRadians);

// Camera basis vectors: `forward` points at the view center, `right` and `up`
// span the projection plane perpendicular to `forward`.
const worldUp = { x: 0, y: 0, z: 1 };
const forward = viewCenter;
const rightLength = Math.hypot(
  forward.y * worldUp.z - forward.z * worldUp.y,
  forward.z * worldUp.x - forward.x * worldUp.z,
  forward.x * worldUp.y - forward.y * worldUp.x,
);
const right = {
  x: (forward.y * worldUp.z - forward.z * worldUp.y) / rightLength,
  y: (forward.z * worldUp.x - forward.x * worldUp.z) / rightLength,
  z: (forward.x * worldUp.y - forward.y * worldUp.x) / rightLength,
};
const up = {
  x: right.y * forward.z - right.z * forward.y,
  y: right.z * forward.x - right.x * forward.z,
  z: right.x * forward.y - right.y * forward.x,
};

/**
 * Projects a star onto the camera's viewing plane using a perspective
 * (gnomonic) projection. Returns `undefined` for stars behind the camera.
 */
function project(star: Star) {
  const vector = toUnitVector(raToRadians(star), decToRadians(star));

  const depth = vector.x * forward.x + vector.y * forward.y + vector.z * forward.z;
  if (depth <= 0) {
    return undefined;
  }

  const rightComponent = vector.x * right.x + vector.y * right.y + vector.z * right.z;
  const upComponent = vector.x * up.x + vector.y * up.y + vector.z * up.z;

  return {
    x: width / 2 + (rightComponent / depth) * focalLength,
    y: height / 2 - (upComponent / depth) * focalLength,
  };
}

/** Maps visual magnitude to a circle radius, brighter stars being larger. */
function magnitudeToRadius(visualMagnitude: number | undefined) {
  if (visualMagnitude === undefined) {
    return smallestVisualMagnitudeRadius;
  }

  // Each step of 5 magnitudes corresponds to a factor of 100 in brightness;
  // approximate the perceived size falloff with an exponential curve.
  const radius = largestVisualMagnitudeRadius * 2.512 ** (-visualMagnitude / 2);
  return Math.max(smallestVisualMagnitudeRadius, Math.min(largestVisualMagnitudeRadius, radius));
}

function renderStar(star: Star) {
  const position = project(star);
  if (position === undefined) {
    return null;
  }

  const radius = magnitudeToRadius(star.visualMagnitude);

  return html`
    <circle cx="${position.x}" cy="${position.y}" r="${radius}" fill="white">
      <title>HR ${star.harvardRevisedNumber}${star.name ? " - " + star.name : null}</title>
    </circle>
  `;
}

const stars: Star[] = JSON.parse(await fs.readFile("gen/catalog.json", { encoding: "utf8" }));

await fs.writeFile(
  "gen/sky.html",
  "<!DOCTYPE html>\n" +
    html`<html>
      <body style="background: black;">
        <svg
          viewBox="0 0 ${width} ${height}"
          width="${width}"
          height="${height}"
          style="position: fixed; inset: 0; width: 100vw; height: 100vh;"
          preserveAspectRatio="xMidYMid meet"
        >
          ${stars.map(renderStar)}
        </svg>
      </body>
    </html>`.toString(),
);
