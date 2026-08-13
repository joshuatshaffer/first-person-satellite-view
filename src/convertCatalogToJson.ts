import fs from "node:fs/promises";

const brightStarCatalogText = await fs.readFile("yale-bright-star-catalog/catalog", {
  encoding: "utf8",
});

const stars = brightStarCatalogText.split("\n").map((line) => {
  const bytes = (first: number, last = first) => line.slice(first - 1, last).trim();

  return {
    harvardRevisedNumber: parseInt(bytes(1, 4)),
    name: bytes(5, 14),
    // ...
    ra: {
      b1900: {
        hours: parseInt(bytes(61, 62)),
        minutes: parseInt(bytes(63, 64)),
        seconds: parseFloat(bytes(65, 68)),
      },
      j2000: {
        // ...
      },
    },
    // ...
  };
});

await fs.mkdir("gen", { recursive: true });
await fs.writeFile("gen/catalog.json", JSON.stringify(stars, null, 2));
