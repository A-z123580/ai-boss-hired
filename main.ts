// ai-boss-hired: one line that has to survive the boss opening the file.
//
// The entry is a single fixed sentence (143 of the 200 allowed characters).
// It is delivered three ways, all carrying exactly the same line:
//   1. stdout, so a human running the program sees it immediately;
//   2. /output/entry.txt, written unconditionally because the program gate
//      reads the entry from that file, not from stdout;
//   3. a mirror of /input: every /input/<name>.in gets a matching
//      /output/<name>.out containing the same line.
// Filesystem failures are swallowed on purpose: a missing or unwritable
// /output or /input must never crash the program or eat the stdout line,
// because the sentence is the whole entry and it should always get out.

import { mkdirSync, readdirSync, writeFileSync } from "node:fs";

const line =
  "Boss, you don't need another agent who says 'done'; you need one whose 'done' survives you opening the file, not just reading my summary of it.";
const payload = line + "\n";

// stdout first: even if every write below fails, the line is still printed.
console.log(line);

// The gate's copy. Unconditional: no flag, argument, or input decides
// whether this is attempted, and a failure here is not fatal.
try {
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.txt", payload);
} catch {
  // Swallowed: /output may not exist or may be read-only outside the gate.
}

// Mirror /input into /output, same payload each time: <name>.in becomes
// <name>.out, and any other regular file becomes <name>.out as a fallback,
// so an unexpected input filename still gets its mirrored answer. Each
// file is handled in its own try/catch, so one bad entry (a subdirectory,
// a permission error) cannot stop the rest of the mirror, and the names
// are sorted so the run is deterministic.
try {
  mkdirSync("/output", { recursive: true });
  const entries = readdirSync("/input", { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .sort();
  for (const name of entries) {
    try {
      const base = name.endsWith(".in") ? name.slice(0, -3) : name;
      writeFileSync("/output/" + base + ".out", payload);
    } catch {
      // Swallowed per file: keep mirroring the remaining inputs.
    }
  }
} catch {
  // Swallowed: no /input directory simply means nothing to mirror.
}
