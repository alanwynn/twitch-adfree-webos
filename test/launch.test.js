import assert from 'node:assert/strict';
import test from 'node:test';
import { getChannelUrl, getLaunchChannel } from '../src/utils/launch.js';

test('reads the channel from JSON text and from an object', () => {
  assert.equal(getLaunchChannel('{"channel":"jabo"}'), 'jabo');
  assert.equal(getLaunchChannel({ channel: 'jabo' }), 'jabo');
});

test('returns no channel for missing or broken parameters', () => {
  for (const value of ['', '{}', 'nope', 'null', null, undefined, {}]) {
    assert.equal(getLaunchChannel(value), '');
  }
});

test('builds the home and channel addresses', () => {
  assert.equal(getChannelUrl(''), 'https://lg.tv.twitch.tv/');
  assert.equal(getChannelUrl('jabo'), 'https://lg.tv.twitch.tv/jabo');
});
