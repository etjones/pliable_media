/** Where published media lives: the repository and branch that links point at. The one place this is set is
 *  media.config.json; PLIABLE_MEDIA_REPOSITORY and PLIABLE_MEDIA_BRANCH override it for one run. */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export interface Settings {
  repository: string;
  branch: string;
}

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The settings from the config file's text, with any overrides from the environment. */
export function parseSettings(text: string, env: Record<string, string | undefined>): Settings {
  const file = JSON.parse(text) as Partial<Settings>;
  const repository = env.PLIABLE_MEDIA_REPOSITORY ?? file.repository;
  const branch = env.PLIABLE_MEDIA_BRANCH ?? file.branch;
  if (!repository) throw new Error("media.config.json has no \"repository\"");
  if (!branch) throw new Error("media.config.json has no \"branch\"");
  return { repository, branch };
}

export function loadSettings(): Settings {
  return parseSettings(readFileSync(join(ROOT, "media.config.json"), "utf8"), process.env);
}
