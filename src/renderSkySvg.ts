import fs from "node:fs/promises";
import { html } from "simple-html-template-tag";

import type { Star } from "./convertCatalogToJson.js";

const stars: Star[] = JSON.parse(
  await fs.readFile("gen/catalog.json", {
    encoding: "utf8",
  }),
);

const width = 1920;
const hight = 1080;

function renderStar(star: Star) {
  throw new Error("not implemented");
}

await fs.writeFile(
  "gen/sky.html",
  "<!DOCTYPE html>\n" +
    html`<html>
      <body>
        <svg viewBox="0 0 ${width} ${hight}" width="${width}" hight="${hight}">
          ${stars.map(renderStar)}
        </svg>
      </body>
    </html>`.toString(),
);
