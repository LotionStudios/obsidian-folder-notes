/**
 * Pure helpers for the custom icon map (path -> icon id).
 * Kept free of Obsidian imports so they can be unit tested with plain Node.
 */

export type IconMap = Record<string, string>;

function isSameOrInside(path: string, base: string): boolean {
	return path === base || path.startsWith(base + '/');
}

/**
 * Moves icon entries when a file or folder is renamed or moved.
 * Entries for descendants of a renamed folder move with it.
 * Returns true when the map changed.
 */
export function remapIconPaths(map: IconMap, oldPath: string, newPath: string): boolean {
	if (!oldPath || oldPath === newPath) return false;
	let changed = false;
	for (const key of Object.keys(map)) {
		if (!isSameOrInside(key, oldPath)) continue;
		const target = newPath + key.slice(oldPath.length);
		const icon = map[key];
		delete map[key];
		map[target] = icon;
		changed = true;
	}
	return changed;
}

/**
 * Removes the entry for a deleted path and for anything inside it.
 * Uses a "/" boundary so deleting "Foo" never touches "Foobar".
 * Returns true when the map changed.
 */
export function removeIconPaths(map: IconMap, path: string): boolean {
	let changed = false;
	for (const key of Object.keys(map)) {
		if (isSameOrInside(key, path)) {
			delete map[key];
			changed = true;
		}
	}
	return changed;
}

/**
 * Adds an icon to the front of a recently used list, without duplicates.
 */
export function pushRecentIcon(recent: string[], iconId: string, max: number): string[] {
	return [iconId, ...recent.filter((id) => id !== iconId)].slice(0, max);
}
