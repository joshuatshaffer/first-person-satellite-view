import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  TextureLoader,
} from "three";
import { Store } from "../jotai-types";
import { lookAnglesToPosition } from "../lookAnglesToPosition";
import { radii } from "../scenePositions";
import { observerGdAtom } from "../settings";
import { timeAtom } from "../Time";
import { Star, stars } from "./convertCatalogToJson";
import diskUrl from "./disc.png";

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
    positions.push(position.x, position.y, position.z);
    colors.push(1, 1, 1);
    sizes.push(magnitudeToRadius(star.visualMagnitude));
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("customColor", new Float32BufferAttribute(colors, 3));
  geometry.setAttribute("size", new Float32BufferAttribute(sizes, 1));

  const material = new ShaderMaterial({
    uniforms: {
      color: { value: new Color(0xffffff) },
      pointTexture: {
        value: new TextureLoader().load(diskUrl),
      },
      alphaTest: { value: 0.9 },
    },
    vertexShader: `
      attribute float size;
      attribute vec3 customColor;

      varying vec3 vColor;

      void main() {

        vColor = customColor;

        vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );

        gl_PointSize = size * ( 300.0 / -mvPosition.z );

        gl_Position = projectionMatrix * mvPosition;

      }
    `,
    fragmentShader: `
      uniform vec3 color;
      uniform sampler2D pointTexture;
      uniform float alphaTest;

      varying vec3 vColor;

      void main() {

        gl_FragColor = vec4( color * vColor, 1.0 );

        gl_FragColor = gl_FragColor * texture2D( pointTexture, gl_PointCoord );

        if ( gl_FragColor.a < alphaTest ) discard;

      }
    `,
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
