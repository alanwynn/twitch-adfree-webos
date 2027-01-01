import assert from 'node:assert/strict';
import test from 'node:test';
import { getTwitchUsername, withTimeout } from '../src/utils/utils.js';

test('only reads a channel from channel pages', () => {
  assert.equal(getTwitchUsername('https://lg.tv.twitch.tv/jabo'), 'jabo');
  for (const page of ['', 'following', 'directory', 'search', 'login']) {
    assert.equal(getTwitchUsername(`https://lg.tv.twitch.tv/${page}`), null);
  }
});

test('gives up on a request that never answers', async () => {
  await assert.rejects(withTimeout(new Promise(() => {}), 10), /Timed out/);
  assert.equal(await withTimeout(Promise.resolve('ok'), 1000), 'ok');
});
