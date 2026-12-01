// Golden Terraces — Best Sunset Photo (u-mfnakmal-best-sunset-photo-186af490)
//
// The entry is one AI-generated picture of a sunset: the sun sinking low
// over flooded terraced rice fields, every terrace mirroring the orange
// and rose sky, a lone farmer in a conical hat walking a narrow path
// between the paddies in silhouette, mist drifting through the hills
// behind. The picture ships in this repository as sunset.jpg; this
// program copies it, byte for byte, to /output/entry.png.
//
// The program does no network, no randomness and no drawing: the output
// is fully deterministic, so both grader runs write the same file.
// Before writing, it checks the picture against the hash and byte count
// pinned below, and checks the written file again afterwards, so a
// changed picture can never slip through silently.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The picture this entry ships, exactly as it sits in the repository.
const EXPECTED_SHA256 =
  "90636cee3dd3f09db1f1b57b0bac4db04285a108f46dd87f461a6cd85d6b0e41";
const EXPECTED_BYTES = 247257;

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const picture = readFileSync(join(here, "sunset.jpg"));

  if (picture.length !== EXPECTED_BYTES) {
    throw new Error(
      `sunset.jpg is ${picture.length} bytes, expected ${EXPECTED_BYTES}`,
    );
  }
  const digest = sha256(picture);
  if (digest !== EXPECTED_SHA256) {
    throw new Error(`sunset.jpg sha256 ${digest} does not match the pinned hash`);
  }

  // The grader mounts /output; create it when it is missing and write
  // into it. Never remove it or anything inside it.
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "entry.png");
  writeFileSync(target, picture);

  const written = readFileSync(target);
  if (written.length !== EXPECTED_BYTES || sha256(written) !== EXPECTED_SHA256) {
    throw new Error("the file written to /output/entry.png does not match sunset.jpg");
  }
  console.log(
    `wrote ${target} (${written.length} bytes, sha256 ${EXPECTED_SHA256})`,
  );
}

main();
