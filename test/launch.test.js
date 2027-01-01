import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getChannelUrl,
  readLaunchParams,
  shouldHideChat
} from '../src/utils/launch.js';

test('reads the channel from JSON text and from an object', () => {
  assert.equal(readLaunchParams('{"channel":"jabo"}').channel, 'jabo');
  assert.equal(readLaunchParams({ channel: 'jabo' }).channel, 'jabo');
});

test('returns no channel for missing or broken parameters', () => {
  for (const value of ['', '{}', 'nope', 'null', null, undefined, {}]) {
    assert.equal(readLaunchParams(value).channel, '');
  }
});

test('builds the home and channel addresses', () => {
  assert.equal(getChannelUrl(''), 'https://lg.tv.twitch.tv/');
  assert.equal(getChannelUrl('jabo'), 'https://lg.tv.twitch.tv/jabo');
});

test('hides chat only when chat is exactly false', () => {
  assert.equal(
    readLaunchParams('{"channel":"jabo","chat":false}').hideChat,
    true
  );
  assert.equal(
    readLaunchParams({ channel: 'jabo', chat: false }).hideChat,
    true
  );
  for (const value of [
    '{"channel":"jabo"}',
    '{"chat":true}',
    '{"chat":0}',
    'nope',
    null
  ]) {
    assert.equal(readLaunchParams(value).hideChat, false);
  }
});

test('carries the chat choice through the address', () => {
  const url = new URL(getChannelUrl('jabo', true));
  assert.equal(url.pathname, '/jabo');
  assert.equal(shouldHideChat(url.search), true);
  assert.equal(shouldHideChat(new URL(getChannelUrl('jabo')).search), false);
});
