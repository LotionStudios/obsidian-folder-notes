import { FuzzySuggestModal, getIconIds, setIcon, type App, type FuzzyMatch } from 'obsidian';

const LUCIDE_PREFIX = 'lucide-';
const PICKER_LIMIT = 150;

/**
 * Fuzzy picker over Obsidian's bundled Lucide icons.
 * Recently used icons are listed first while the search box is empty.
 */
export class IconPickerModal extends FuzzySuggestModal<string> {
	private readonly recent: string[];
	private readonly onPick: (iconId: string) => void;

	constructor(app: App, recent: string[], onPick: (iconId: string) => void) {
		super(app);
		this.recent = recent;
		this.onPick = onPick;
		this.limit = PICKER_LIMIT;
		this.setPlaceholder('Search Lucide icons (for example star, folder, music)');
	}

	getItems(): string[] {
		const lucide = getIconIds().filter((id) => id.startsWith(LUCIDE_PREFIX));
		const available = new Set(lucide);
		const recent = this.recent.filter((id) => available.has(id));
		const recentSet = new Set(recent);
		return [...recent, ...lucide.filter((id) => !recentSet.has(id)).sort()];
	}

	getItemText(iconId: string): string {
		return displayIconName(iconId);
	}

	renderSuggestion(match: FuzzyMatch<string>, el: HTMLElement): void {
		el.addClass('fn-icon-picker-item');
		const iconEl = el.createSpan({ cls: 'fn-icon-picker-preview' });
		setIcon(iconEl, match.item);
		const textEl = el.createSpan();
		super.renderSuggestion(match, textEl);
	}

	onChooseItem(iconId: string): void {
		this.onPick(iconId);
	}
}

export function displayIconName(iconId: string): string {
	return iconId.startsWith(LUCIDE_PREFIX) ? iconId.slice(LUCIDE_PREFIX.length) : iconId;
}
