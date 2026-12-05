import fs from "node:fs/promises";

export interface StarNote {
  count: number | undefined;
  category: string | undefined;
  remark: string | undefined;
}

export type Star = (typeof stars)[number];

const brightStarCatalogText = await fs.readFile("yale-bright-star-catalog/catalog.txt", {
  encoding: "utf8",
});

const stars = brightStarCatalogText.split("\n").map((line) => {
  const parseField =
    <T>(parse: (value: string) => T) =>
    (firstByte: number, lastByte = firstByte) =>
      parse(line.slice(firstByte - 1, lastByte).trim());

  const bytes = parseField((x) => x || undefined);
  const int = parseField((value) => (value === "" ? undefined : parseInt(value, 10)));
  const float = parseField((value) => (value === "" ? undefined : parseFloat(value)));
  const sign = parseField((value) => (value === "-" ? -1 : +1));

  return {
    harvardRevisedNumber: int(1, 4),
    name: bytes(5, 14),
    durchmusterungIdentification: bytes(15, 25),
    henryDraperCatalogNumber: int(26, 31),
    saoCatalogNumber: int(32, 37),
    fk5Number: int(38, 41),
    infraredFlag: bytes(42, 42),
    infraredReferenceFlag: bytes(43, 43),
    multipleStarCode: bytes(44, 44),
    adsDesignation: bytes(45, 49),
    adsComponents: bytes(50, 51),
    variableStarId: bytes(52, 60),
    ra: {
      b1900: {
        hours: int(61, 62),
        minutes: int(63, 64),
        seconds: float(65, 68),
      },
      j2000: {
        hours: int(76, 77),
        minutes: int(78, 79),
        seconds: float(80, 83),
      },
    },
    dec: {
      b1900: {
        sign: sign(69, 69),
        degrees: int(70, 71),
        arcminutes: int(72, 73),
        arcseconds: int(74, 75),
      },
      j2000: {
        sign: sign(84, 84),
        degrees: int(85, 86),
        arcminutes: int(87, 88),
        arcseconds: int(89, 90),
      },
    },
    galacticLongitude: float(91, 96),
    galacticLatitude: float(97, 102),
    visualMagnitude: float(103, 107),
    visualMagnitudeCode: bytes(108, 108),
    visualMagnitudeUncertaintyFlag: bytes(109, 109),
    bMinusV: float(110, 114),
    bMinusVUncertaintyFlag: bytes(115, 115),
    uMinusB: float(116, 120),
    uMinusBUncertaintyFlag: bytes(121, 121),
    rMinusI: float(122, 126),
    rMinusISystemCode: bytes(127, 127),
    spectralType: bytes(128, 147),
    spectralTypeCode: bytes(148, 148),
    properMotion: {
      ra: float(149, 154),
      dec: float(155, 160),
    },
    parallaxCode: bytes(161, 161),
    parallax: float(162, 166),
    radialVelocity: int(167, 170),
    radialVelocityComment: bytes(171, 174),
    rotationalVelocityLimitCharacters: bytes(175, 176),
    rotationalVelocity: int(177, 179),
    rotationalVelocityUncertaintyFlag: bytes(180, 180),
    magnitudeDifference: float(181, 184),
    separation: float(185, 190),
    multipleComponentIds: bytes(191, 194),
    multipleComponentCount: int(195, 196),
    notes: [] as StarNote[],
  };
});

const starsByHarvardRevisedNumber = new Map(stars.map((star) => [star.harvardRevisedNumber, star]));

const brightStarNotesText = await fs.readFile("yale-bright-star-catalog/notes.txt", {
  encoding: "utf8",
});

for (const line of brightStarNotesText.split("\n")) {
  const parseField =
    <T>(parse: (value: string) => T) =>
    (firstByte: number, lastByte = firstByte) =>
      parse(line.slice(firstByte - 1, lastByte).trim());

  const bytes = parseField((x) => x || undefined);
  const int = parseField((value) => (value === "" ? undefined : parseInt(value, 10)));

  const harvardRevisedNumber = int(2, 5);

  starsByHarvardRevisedNumber.get(harvardRevisedNumber)?.notes.push({
    count: int(6, 7),
    category: bytes(8, 11),
    remark: bytes(13, 132),
  });
}

await fs.mkdir("gen", { recursive: true });
await fs.writeFile("gen/catalog.json", JSON.stringify(stars, null, 2));
