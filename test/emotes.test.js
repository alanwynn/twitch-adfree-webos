import assert from 'node:assert/strict';
import test from 'node:test';
import { splitEmotes } from '../src/utils/emotes.js';

const find = (name) => (name === 'Kappa' ? 'https://cdn/k.webp' : undefined);
const kappa = { name: 'Kappa', url: 'https://cdn/k.webp' };

test('separates emotes from text and keeps the spacing', () => {
  assert.deepEqual(splitEmotes('hi  Kappa Kappa bye', find), [
    'hi  ',
    kappa,
    ' ',
    kappa,
    ' bye'
  ]);
});

test('keeps markup in chat as plain text', () => {
  assert.deepEqual(splitEmotes('<img src=x onerror=alert(1)> Kappa', find), [
    '<img src=x onerror=alert(1)> ',
    kappa
  ]);
});

test('returns null when there are no emotes', () => {
  assert.equal(splitEmotes('hello', find), null);
  assert.equal(splitEmotes('', find), null);
});
