/** Links to published files, built from the settings so nothing else names the repository. */
import type { Settings } from "./settings.ts";

export interface RepositoryName {
  owner: string;
  name: string;
}

/** The owner and name in a GitHub repository address (https or ssh form, with or without ".git"). */
export function repositoryName(repository: string): RepositoryName {
  const found = /github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(repository);
  if (!found) throw new Error(`Not a GitHub repository address: "${repository}"`);
  return { owner: found[1], name: found[2] };
}

/** The address that serves a published file's bytes, which is what an image in a pull request or issue needs. */
export function rawUrl(settings: Settings, path: string, ref: string = settings.branch): string {
  const { owner, name } = repositoryName(settings.repository);
  const file = path.split("/").filter(Boolean).map(encodeURIComponent).join("/");
  return `https://raw.githubusercontent.com/${owner}/${name}/${encodeURIComponent(ref)}/${file}`;
}

const INLINE = /\.(png|gif|webp|jpe?g|svg)$/i;

/** Markdown that shows the file: an image where GitHub draws one inline, a plain link otherwise (a video in a
 *  repository is not played inline). */
export function markdownFor(settings: Settings, path: string, label: string, ref?: string): string {
  const url = rawUrl(settings, path, ref);
  return INLINE.test(path) ? `![${label}](${url})` : `[${label}](${url})`;
}
