/** Turning a recording into the files that get published. A GIF or WebP plays inline when linked from a pull request
 *  or issue; an MP4 is smaller and sharper but only plays when uploaded by hand. */
import { spawnSync } from "node:child_process";

export type ClipFormat = "gif" | "webp" | "mp4";
export const CLIP_FORMATS: ClipFormat[] = ["gif", "webp", "mp4"];

export interface ClipShape {
  /** Seconds into the recording where the clip starts and ends. */
  start: number;
  end: number;
  /** Width in pixels; the height follows. */
  width: number;
  fps: number;
}

const seconds = (n: number): string => n.toFixed(3);

function cut(input: string, shape: ClipShape): string[] {
  if (!(shape.end > shape.start)) throw new Error(`The clip ends (${shape.end}s) before it starts (${shape.start}s)`);
  return ["-y", "-ss", seconds(shape.start), "-t", seconds(shape.end - shape.start), "-i", input];
}

/** The ffmpeg arguments that make one format from a recording. */
export function ffmpegArgs(format: ClipFormat, input: string, output: string, shape: ClipShape): string[] {
  const sized = `fps=${shape.fps},scale=${shape.width}:-2:flags=lanczos`;
  if (format === "gif") {
    const palette = `${sized},split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`;
    return [...cut(input, shape), "-filter_complex", palette, "-loop", "0", output];
  }
  if (format === "webp") {
    return [...cut(input, shape), "-vf", sized, "-c:v", "libwebp", "-lossless", "0", "-q:v", "72", "-compression_level", "6", "-loop", "0", "-an", output];
  }
  return [...cut(input, shape), "-vf", sized, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", "-an", output];
}

/** Make one format from a recording. Fails if ffmpeg is missing or reports an error. */
export function convert(format: ClipFormat, input: string, output: string, shape: ClipShape): void {
  const run = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", ...ffmpegArgs(format, input, output, shape)], { encoding: "utf8" });
  if (run.error) throw new Error(`ffmpeg could not be started (is it installed?): ${run.error.message}`);
  if (run.status !== 0) throw new Error(`ffmpeg failed making ${output}:\n${run.stderr}`);
}
