/**
 * Pure helpers for "Attach folder note".
 * Kept free of Obsidian imports so they can be unit tested with plain Node.
 */

export type StorageLocation = 'insideFolder' | 'parentFolder' | string;

/**
 * The path a note must have to be the folder note of a folder.
 * Mirrors the path built by turnIntoFolderNote (folderNoteName template,
 * storage location inside the folder or in its parent).
 * Returns null when there is no valid target (for example the vault root).
 */
export function folderNoteTargetPath(
	folderNoteName: string,
	storageLocation: StorageLocation,
	folderPath: string,
	folderName: string,
	parentPath: string | null | undefined,
	extension: string,
): string | null {
	if (!folderPath || folderPath === '/' || !folderName) return null;
	const fileName = folderNoteName.replace('{{folder_name}}', folderName);
	if (!fileName.trim()) return null;
	const ext = extension.replace(/^\./, '');
	if (storageLocation === 'parentFolder') {
		if (parentPath === null || parentPath === undefined) return null;
		const parent = parentPath.trim();
		return parent === '' || parent === '/' ? `${fileName}.${ext}` : `${parent}/${fileName}.${ext}`;
	}
	return `${folderPath}/${fileName}.${ext}`;
}

export type AttachDecision = 'reattach' | 'blocked' | 'rename';

/**
 * Decides what attaching `chosenPath` to a folder whose folder-note path is
 * `targetPath` should do, given every file path in the vault.
 * - reattach: the chosen note already sits at the target path (no rename).
 * - blocked:  something else already occupies the target path. The check
 *             ignores case, because Windows and macOS file systems do too.
 * - rename:   the target path is free, so the chosen note can be renamed there.
 */
export function decideAttach(
	chosenPath: string,
	targetPath: string,
	existingPaths: Iterable<string>,
): AttachDecision {
	if (chosenPath === targetPath) return 'reattach';
	const target = targetPath.toLowerCase();
	for (const p of existingPaths) {
		if (p !== chosenPath && p.toLowerCase() === target) return 'blocked';
	}
	return 'rename';
}
