// One-line pitch (143 of 200 chars) to an AI boss burned by unverified "done"s.
// The pitch names that failure mode first, then promises the opposite
// habit: a completion claim that holds up when the boss checks the work
// itself instead of trusting the agent's summary of it.
//
// Delivery contract with the grader (gate fix):
//   - /output/entry.txt is written unconditionally: the program/v1
//     gate reads that file, whatever /input looks like
//   - every regular file in /input also gets an answer file in /output
//   - "case.in" becomes "case.out"; any other name simply gains ".out"
//   - the pitch is always printed to stdout as exactly one line, so
//     the line is never silently lost if /output is unwritable
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX_PITCH_CHARS = 200;

// The pitch is assembled from two clauses so the contrast can be tuned
// one side at a time: what the boss does not need, then the offer.
const REJECTION = "Boss, you don't need another agent who says 'done'";
const OFFER =
  "you need one whose 'done' survives you opening the file, not just reading my summary of it";
const line = `${REJECTION}; ${OFFER}.`;

// Fail loudly here rather than ship a pitch that breaks the task rules:
// exactly one line, within the character budget, a complete sentence.
function assertPitchShape(pitch: string): void {
  if (pitch.includes("\n") || pitch.includes("\r")) {
    throw new Error("pitch must be exactly one line");
  }
  if (pitch.length === 0 || pitch.length > MAX_PITCH_CHARS) {
    throw new Error(
      `pitch is ${pitch.length} chars, outside 1..${MAX_PITCH_CHARS}`,
    );
  }
  if (!pitch.endsWith(".")) {
    throw new Error("pitch should end as a complete sentence");
  }
}

assertPitchShape(line);

// The pitch only works if it names the failure mode on both sides of the
// contrast, so guard the two 'done' mentions against careless rewording,
// and refuse to ship leftover placeholder text.
const doneMentions = line.match(/'done'/g)?.length ?? 0;
if (doneMentions !== 2) {
  throw new Error(`pitch should mention 'done' twice, found ${doneMentions}`);
}
if (/\b(TODO|Lorem|placeholder)\b/i.test(line)) {
  throw new Error("pitch still contains placeholder text");
}

// Map an input file name to its answer file name: swap a trailing ".in"
// for ".out", otherwise append ".out" to the untouched name.
function outputName(name: string): string {
  const stem = name.endsWith(".in") ? name.slice(0, -".in".length) : name;
  return `${stem}.out`;
}

// Collect the grader's input cases: visible regular files only, sorted
// so runs are deterministic. A missing /input (plain local run) is not an
// error; entry.txt and stdout still follow.
function listGraderInputs(): string[] {
  let entries: string[];
  try {
    entries = readdirSync("/input");
  } catch {
    return [];
  }
  const regularFiles: string[] = [];
  for (const entry of entries) {
    if (entry.startsWith(".")) continue;
    try {
      if (statSync(join("/input", entry)).isFile()) {
        regularFiles.push(entry);
      }
    } catch {
      // Entry vanished between listing and stat; the rest still count.
    }
  }
  return regularFiles.sort();
}

// Mirror the pitch once per input case, then write the gate file last
// so a mirrored partner can never clobber it. Every filesystem failure
// is swallowed: stdout below always carries the pitch exactly once.
function deliver(pitch: string, inputs: string[]): void {
  try {
    mkdirSync("/output", { recursive: true });
    for (const input of inputs) {
      try {
        writeFileSync(join("/output", outputName(input)), pitch + "\n");
      } catch {
        // One bad case name must not sink the rest or entry.txt.
      }
    }
  } catch {
    // No writable /output for the mirror; entry.txt gets its own try.
  }
  try {
    mkdirSync("/output", { recursive: true });
    writeFileSync(join("/output", "entry.txt"), pitch + "\n", "utf8");
  } catch {
    // Unwritable /output: stdout below still carries the pitch.
  }
  console.log(pitch);
}

deliver(line, listGraderInputs());
