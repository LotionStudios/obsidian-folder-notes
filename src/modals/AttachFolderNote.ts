import { FuzzySuggestModal, type App, type TFile, type TFolder } from 'obsidian';

/**
 * Fuzzy picker over the vault's markdown notes, used by "Attach folder note".
 */
export class AttachFolderNoteModal extends FuzzySuggestModal<TFile> {
	private readonly notes: TFile[];
	private readonly onPick: (file: TFile) => void;

	constructor(app: App, folder: TFolder, notes: TFile[], onPick: (file: TFile) => void) {
		super(app);
		this.notes = notes;
		this.onPick = onPick;
		this.setPlaceholder(`Choose a note to attach as the folder note for "${folder.name}"`);
	}

	getItems(): TFile[] {
		return this.notes;
	}

	getItemText(file: TFile): string {
		return file.path;
	}

	onChooseItem(file: TFile): void {
		this.onPick(file);
	}
}
