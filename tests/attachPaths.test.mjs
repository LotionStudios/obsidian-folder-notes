import { test } from 'node:test';
import assert from 'node:assert/strict';
import { folderNoteTargetPath, decideAttach } from '../src/functions/attachPaths.ts';

test('insideFolder target uses the template inside the folder', () => {
	assert.equal(
		folderNoteTargetPath('{{folder_name}}', 'insideFolder', 'Projects/Alpha', 'Alpha', 'Projects', 'md'),
		'Projects/Alpha/Alpha.md',
	);
	assert.equal(
		folderNoteTargetPath('_ {{folder_name}}', 'insideFolder', 'Alpha', 'Alpha', '', '.md'),
		'Alpha/_ Alpha.md',
	);
});

test('parentFolder target sits beside the folder', () => {
	assert.equal(
		folderNoteTargetPath('{{folder_name}}', 'parentFolder', 'Projects/Alpha', 'Alpha', 'Projects', 'md'),
		'Projects/Alpha.md',
	);
	assert.equal(
		folderNoteTargetPath('{{folder_name}}', 'parentFolder', 'Alpha', 'Alpha', '', 'md'),
		'Alpha.md',
	);
});

test('vault root and missing parent have no target', () => {
	assert.equal(folderNoteTargetPath('{{folder_name}}', 'insideFolder', '', '', null, 'md'), null);
	assert.equal(folderNoteTargetPath('{{folder_name}}', 'insideFolder', '/', '', null, 'md'), null);
	assert.equal(folderNoteTargetPath('{{folder_name}}', 'parentFolder', 'A', 'A', null, 'md'), null);
});

test('chosen note already at target is a reattach', () => {
	assert.equal(decideAttach('A/A.md', 'A/A.md', ['A/A.md', 'A']), 'reattach');
});

test('another file at target blocks, never overwrites', () => {
	assert.equal(decideAttach('Inbox/idea.md', 'A/A.md', ['Inbox/idea.md', 'A', 'A/A.md']), 'blocked');
});

test('blocking ignores case (Windows/macOS file systems)', () => {
	assert.equal(decideAttach('Inbox/idea.md', 'A/A.md', ['Inbox/idea.md', 'a/a.md']), 'blocked');
});

test('free target allows a rename', () => {
	assert.equal(decideAttach('Inbox/idea.md', 'A/A.md', ['Inbox/idea.md', 'A', 'A/other.md']), 'rename');
});
