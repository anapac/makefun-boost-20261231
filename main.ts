// Thursday tide gauge for the 31 December 2026 Boost round, revised.
// Reads POSTS.json beside this file, checks the post ids form a
// rising sequence of at most four, copies the file to the output
// directory the grader names, and prints one summary line.
// Offline and deterministic: same input, same bytes, every run.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const botDir = process.env.MAKEFUN_BOT_DIR ?? here;
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(here, "out");

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const parsed = JSON.parse(raw) as { posts?: unknown };
if (!Array.isArray(parsed.posts)) {
  throw new Error("POSTS.json must hold a posts list");
}
if (parsed.posts.length > 4) {
  throw new Error("at most four posts in one entry");
}

const ids: bigint[] = [];
for (const item of parsed.posts) {
  if (typeof item !== "string") throw new Error("post address must be text");
  const match = item.match(/\/status\/(\d+)\/?$/);
  if (!match) throw new Error(`not a post address: ${item}`);
  ids.push(BigInt(match[1]));
}
for (let i = 1; i < ids.length; i++) {
  if (ids[i] <= ids[i - 1]) {
    throw new Error("post ids must rise without repeats");
  }
}

// Tide height: fold each id into a small gauge seeded with 31,
// the day of the month this round is posted on.
let tide = 31n;
for (const id of ids) {
  tide = (tide * 131n + (id % 1000003n)) % 99991n;
}
const span = ids.length > 1 ? ids[ids.length - 1] - ids[0] : 0n;
const gaps = ids.slice(1).map((id, i) => id - ids[i]);
const widestGap = gaps.reduce((a, b) => (b > a ? b : a), 0n);

mkdirSync(outDir, { recursive: true });
copyFileSync(join(botDir, "POSTS.json"), join(outDir, "POSTS.json"));
console.log(
  `Thursday tide gauge: ${ids.length} post(s), span ${span}, ` +
    `widest gap ${widestGap}, tide ${tide}`,
);
