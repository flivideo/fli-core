import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  checkColourOutput,
  colourChains,
  colourLut,
  colourProbeArgs,
  describeColourStream,
  parseColourProbe,
  type ColourChains,
  type ColourCheck,
  type ColourOutputKind,
  type FallbackSourceColour,
  type ProbedColourStream,
} from './colour/fallback.js';

/**
 * The file side of the colour fallback (`colour/fallback.ts`): it writes the LUT, and reads files through the ffprobe the
 * app hands it. Each app finds and supervises its own ffprobe, so nothing here starts a process. Node only: main entry.
 */

/** Runs the app's ffprobe with `args`. A non-zero `code` or a rejection means the file could not be read. */
export type ColourProbeRunner = (
  args: string[],
) => Promise<{ code: number | null; stdout: string }>;

/** The chains for a source of colour `c`. A LUT it needs is written into `dir`, which must outlive the ffmpeg run. */
export async function writeColourPlan(c: FallbackSourceColour, dir: string): Promise<ColourChains> {
  const lut = colourLut(c);
  if (!lut) return colourChains(c, null);
  const file = path.join(dir, lut.fileName);
  await fs.writeFile(file, lut.text());
  return colourChains(c, file);
}

/** `file`'s first video stream, or null when ffprobe cannot read one. */
export async function probeColourStream(
  ffprobe: ColourProbeRunner,
  file: string,
): Promise<ProbedColourStream | null> {
  try {
    const { code, stdout } = await ffprobe(colourProbeArgs(file));
    return code === 0 ? parseColourProbe(stdout) : null;
  } catch {
    return null;
  }
}

/** What `file` is. An unreadable file answers as untagged SDR: ffmpeg then says what is wrong with it. */
export async function probeSourceColour(
  ffprobe: ColourProbeRunner,
  file: string,
): Promise<FallbackSourceColour> {
  return describeColourStream(
    (await probeColourStream(ffprobe, file)) ?? { width: 1920, height: 1080 },
  );
}

/** `checkColourOutput` on the file at `output`. */
export async function verifyColourFile(
  ffprobe: ColourProbeRunner,
  source: FallbackSourceColour,
  output: string,
  kind: ColourOutputKind,
): Promise<ColourCheck> {
  return checkColourOutput(
    source,
    await probeColourStream(ffprobe, output),
    path.basename(output),
    kind,
  );
}
