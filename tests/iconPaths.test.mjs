import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remapIconPaths, removeIconPaths, pushRecentIcon } from '../src/functions/iconPaths.ts';

test('rename moves the exact entry', () => {
	const m = { 'A/note.md': 'star' };
	assert.equal(remapIconPaths(m, 'A/note.md', 'A/renamed.md'), true);
	assert.deepEqual(m, { 'A/renamed.md': 'star' });
});

test('folder rename moves descendants too', () => {
	const m = { 'A': 'folder', 'A/b.md': 'star', 'A/C/d.md': 'heart', 'AB/x.md': 'keep' };
	remapIconPaths(m, 'A', 'Z/A2');
	assert.deepEqual(m, { 'Z/A2': 'folder', 'Z/A2/b.md': 'star', 'Z/A2/C/d.md': 'heart', 'AB/x.md': 'keep' });
});

test('rename with no matching entry is a no-op', () => {
	const m = { 'X.md': 'star' };
	assert.equal(remapIconPaths(m, 'Y.md', 'Z.md'), false);
	assert.equal(remapIconPaths(m, 'X.md', 'X.md'), false);
	assert.deepEqual(m, { 'X.md': 'star' });
});

test('child rename events after a folder rename are harmless', () => {
	const m = { 'A/b.md': 'star' };
	remapIconPaths(m, 'A', 'B');
	assert.equal(remapIconPaths(m, 'A/b.md', 'B/b.md'), false);
	assert.deepEqual(m, { 'B/b.md': 'star' });
});

test('delete removes path and descendants only, with a / boundary', () => {
	const m = { 'Foo': 'a', 'Foo/x.md': 'b', 'Foobar': 'c', 'Foobar/y.md': 'd' };
	assert.equal(removeIconPaths(m, 'Foo'), true);
	assert.deepEqual(m, { 'Foobar': 'c', 'Foobar/y.md': 'd' });
});

test('recent icons list is deduplicated and capped', () => {
	let r = [];
	for (const id of ['a', 'b', 'c', 'a', 'd']) r = pushRecentIcon(r, id, 3);
	assert.deepEqual(r, ['d', 'a', 'c']);
});
