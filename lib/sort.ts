export type SortDir = "asc" | "desc";

/**
 * Reads ?sort=…&dir=… from the URL. Unknown or missing sort → the page's default.
 * A sort given without a direction is ascending.
 */
export function parseSort<K extends string>(
  params: { sort?: string; dir?: string },
  keys: readonly K[],
  fallback: { key: K; dir: SortDir },
): { key: K; dir: SortDir } {
  if (!params.sort || !keys.includes(params.sort as K)) return fallback;
  return { key: params.sort as K, dir: params.dir === "desc" ? "desc" : "asc" };
}

/** Direction a sort button switches to: ascending first, then flips when it is already active. */
export function nextSortDir(isActive: boolean, current: SortDir): SortDir {
  return isActive && current === "asc" ? "desc" : "asc";
}
