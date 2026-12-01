import { setIcon, type Menu, type TAbstractFile } from 'obsidian';
import type FolderNotesPlugin from '../main';
import { IconPickerModal, displayIconName } from '../modals/IconPicker';
import { pushRecentIcon, remapIconPaths, removeIconPaths } from './iconPaths';
import { getFileExplorerElement } from './styleFunctions';

export const CUSTOM_ICON_CLASS = 'fn-custom-icon';
const TITLE_SELECTOR = '.nav-file-title, .nav-folder-title';
const RECENT_MAX = 12;

/**
 * User-assigned Lucide icons for any file or folder in the file explorer.
 * Icons are display only: no file name or note content is ever changed.
 * Choices are stored in the plugin settings keyed by vault path and follow
 * renames, moves and deletes.
 */
export class CustomIconManager {
	private readonly plugin: FolderNotesPlugin;
	private observer: MutationObserver | null = null;

	constructor(plugin: FolderNotesPlugin) {
		this.plugin = plugin;
	}

	load(): void {
		const s = this.plugin.settings;
		// Copy so the shared DEFAULT_SETTINGS objects are never mutated.
		s.customIcons = { ...(s.customIcons ?? {}) };
		s.recentIcons = [...(s.recentIcons ?? [])];

		this.plugin.registerEvent(this.plugin.app.vault.on('rename', (file, oldPath) => {
			if (remapIconPaths(this.plugin.settings.customIcons, oldPath, file.path)) {
				void this.plugin.saveSettings();
			}
			this.applyForPathAndChildren(file.path);
		}));
		this.plugin.registerEvent(this.plugin.app.vault.on('delete', (file) => {
			if (removeIconPaths(this.plugin.settings.customIcons, file.path)) {
				void this.plugin.saveSettings();
			}
		}));
		this.plugin.registerEvent(this.plugin.app.workspace.on('file-menu', (menu, file) => {
			this.addMenuItems(menu, file);
		}));
		this.plugin.registerEvent(this.plugin.app.workspace.on('layout-change', () => {
			this.refresh();
		}));
		this.plugin.app.workspace.onLayoutReady(() => {
			this.refresh();
			this.observe();
		});

		this.plugin.addCommand({
			id: 'set-icon-for-active-file',
			name: 'Set icon for the active file',
			checkCallback: (checking) => {
				const file = this.plugin.app.workspace.getActiveFile();
				if (!file || !this.plugin.settings.customIconsEnabled) return false;
				if (!checking) this.openPicker(file);
				return true;
			},
		});
		this.plugin.addCommand({
			id: 'reset-icon-for-active-file',
			name: 'Reset icon for the active file',
			checkCallback: (checking) => {
				const file = this.plugin.app.workspace.getActiveFile();
				if (!file || !this.plugin.settings.customIcons[file.path]) return false;
				if (!checking) void this.resetIcon(file.path);
				return true;
			},
		});
	}

	unload(): void {
		this.observer?.disconnect();
		this.observer = null;
		removeAllCustomIcons();
	}

	async setIcon(path: string, iconId: string): Promise<void> {
		this.plugin.settings.customIcons[path] = iconId;
		this.plugin.settings.recentIcons = pushRecentIcon(
			this.plugin.settings.recentIcons, iconId, RECENT_MAX,
		);
		await this.plugin.saveSettings();
		this.applyForPath(path);
	}

	async resetIcon(path: string): Promise<void> {
		delete this.plugin.settings.customIcons[path];
		await this.plugin.saveSettings();
		this.applyForPath(path);
	}

	openPicker(file: TAbstractFile): void {
		new IconPickerModal(this.plugin.app, this.plugin.settings.recentIcons, (iconId) => {
			void this.setIcon(file.path, iconId);
		}).open();
	}

	/** Removes every drawn icon, then redraws from settings (or leaves them off when disabled). */
	refresh(): void {
		removeAllCustomIcons();
		if (!this.plugin.settings.customIconsEnabled) return;
		for (const path of Object.keys(this.plugin.settings.customIcons)) {
			this.applyForPath(path);
		}
	}

	private addMenuItems(menu: Menu, file: TAbstractFile): void {
		if (!this.plugin.settings.customIconsEnabled) return;
		const current = this.plugin.settings.customIcons[file.path];
		menu.addItem((item) => item
			.setTitle(current ? 'Change icon' : 'Set icon')
			.setIcon('smile-plus')
			.onClick(() => this.openPicker(file)));
		if (current) {
			menu.addItem((item) => item
				.setTitle(`Reset icon (${displayIconName(current)})`)
				.setIcon('rotate-ccw')
				.onClick(() => void this.resetIcon(file.path)));
		}
	}

	private applyForPathAndChildren(path: string): void {
		if (!this.plugin.settings.customIconsEnabled) return;
		for (const key of Object.keys(this.plugin.settings.customIcons)) {
			if (key === path || key.startsWith(path + '/')) this.applyForPath(key);
		}
	}

	private applyForPath(path: string): void {
		const targets = new Set<HTMLElement>();
		const item = getFileExplorerElement(path, this.plugin);
		if (item) targets.add(item);
		activeDocument.querySelectorAll<HTMLElement>(`[data-path="${CSS.escape(path)}"]`)
			.forEach((el) => { if (el.matches(TITLE_SELECTOR)) targets.add(el); });
		targets.forEach((el) => this.drawIcon(el, path));
	}

	private drawIcon(titleEl: HTMLElement, path: string): void {
		titleEl.querySelectorAll(`:scope > .${CUSTOM_ICON_CLASS}`).forEach((el) => el.remove());
		const iconId = this.plugin.settings.customIconsEnabled
			? this.plugin.settings.customIcons[path]
			: undefined;
		if (!iconId) return;
		const content = titleEl.querySelector(
			':scope > .nav-folder-title-content, :scope > .nav-file-title-content',
		);
		if (!content) return;
		const iconEl = createSpan({
			cls: CUSTOM_ICON_CLASS,
			attr: { 'aria-label': displayIconName(iconId) },
		});
		setIcon(iconEl, iconId);
		// Unknown icon id: draw nothing.
		if (!iconEl.firstChild) return;
		titleEl.insertBefore(iconEl, content);
	}

	/** Redraws icons for explorer rows that Obsidian creates later (expanding folders, reopening the explorer). */
	private observe(): void {
		this.observer?.disconnect();
		this.observer = new MutationObserver((mutations) => {
			if (!this.plugin.settings.customIconsEnabled) return;
			const map = this.plugin.settings.customIcons;
			for (const mutation of mutations) {
				for (const node of Array.from(mutation.addedNodes)) {
					if (!(node instanceof HTMLElement)) continue;
					if (node.classList.contains(CUSTOM_ICON_CLASS)) continue;
					const rows: HTMLElement[] = node.matches(TITLE_SELECTOR) ? [node] : [];
					node.querySelectorAll<HTMLElement>(TITLE_SELECTOR).forEach((el) => rows.push(el));
					for (const row of rows) {
						const path = row.getAttribute('data-path');
						if (!path || !map[path]) continue;
						if (row.querySelector(`:scope > .${CUSTOM_ICON_CLASS}`)) continue;
						this.drawIcon(row, path);
					}
				}
			}
		});
		this.observer.observe(activeDocument.body, { childList: true, subtree: true });
	}
}

export function removeAllCustomIcons(): void {
	activeDocument.querySelectorAll(`.${CUSTOM_ICON_CLASS}`).forEach((el) => el.remove());
}
