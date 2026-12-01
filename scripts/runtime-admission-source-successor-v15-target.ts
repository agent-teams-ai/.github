/** The reviewed first installer commit precedes source S; only the second commit embeds S. */
export interface InstallationImage {
  readonly blob: string;
  readonly size: number;
}
export interface InstallationChange {
  readonly path: string;
  readonly before: InstallationImage | null;
  readonly after: InstallationImage;
}
export interface InstallationBinding {
  readonly pullRequest: number;
  readonly pullId: number;
  readonly headRef: string;
  readonly baseSHA: string;
  readonly firstCommitSHA: string;
  readonly changes: readonly InstallationChange[];
}
// Populate only from an actual reviewed post-#501 installer PR, never guessed.
export const INSTALLATION_BINDING: InstallationBinding | null = null;
