import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import {
  findLevelByHeight,
  startNativeSession
} from '../src/utils/native_session.js';

const events = {
  MANIFEST_PARSED: 'parsed',
  LEVEL_SWITCHED: 'switched',
  DESTROYING: 'destroying'
};

class FakeVideo extends EventTarget {
  paused = true;
  currentTime = 0;
  videoHeight = 0;
  children = [];
  ownerDocument = {
    createElement: () => new EventTarget()
  };
  get src() {
    return this.children[0]?.src ?? '';
  }
  set textContent(_) {
    this.children = [];
  }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
  }
  pause() {
    this.paused = true;
    this.dispatchEvent(new Event('pause'));
  }
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  load() {}
  removeAttribute() {}
}

class FakeHls extends EventEmitter {
  media = {};
  levels = [360, 720].map((height) => ({
    height,
    bitrate: height * 1000,
    url: [`${height}.m3u8`]
  }));
  started = 0;
  detachMedia() {
    this.media = null;
  }
  startLoad() {
    this.started++;
  }
  trigger(name, data) {
    this.emit(name, name, data);
  }
}

// The fake clock jumps to the end of a tick, so longer waits go in steps.
function wait(t, seconds) {
  for (let i = 0; i < seconds; i++) t.mock.timers.tick(1000);
}

function setup(t) {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  const hls = new FakeHls();
  const video = new FakeVideo();
  const failures = [];
  const session = startNativeSession({
    hls,
    video,
    events,
    getMasterUrl: () => 'master.m3u8',
    onFail: (reason) => failures.push(reason)
  });
  return { hls, video, failures, session };
}

test('finds the level that matches the picture', () => {
  const levels = [{ height: 360 }, { height: 720 }];
  assert.equal(findLevelByHeight(levels, 720), 1);
  assert.equal(findLevelByHeight(levels, 1080), -1);
  assert.equal(findLevelByHeight([{ height: 0 }], 0), -1);
});

test('hands playback to the TV once the qualities are known', async (t) => {
  const { hls, video } = setup(t);
  const playing = video.play();
  hls.startLoad();
  assert.equal(video.paused, true);

  hls.trigger(events.MANIFEST_PARSED);
  await playing;
  assert.equal(video.src, '720.m3u8');
  assert.equal(video.paused, false);
  assert.equal(hls.media, null);
  assert.equal(hls.started, 0);
});

test('does not start a stream nobody asked to play', (t) => {
  const { hls, video } = setup(t);
  hls.trigger(events.MANIFEST_PARSED);
  assert.equal(video.paused, true);
});

test('switches quality and back to automatic', (t) => {
  const { hls, video } = setup(t);
  const switched = [];
  hls.on(events.LEVEL_SWITCHED, (_, { level }) => switched.push(level));
  hls.trigger(events.MANIFEST_PARSED);
  assert.equal(hls.currentLevel, 1);
  assert.equal(hls.autoLevelEnabled, false);

  hls.currentLevel = 0;
  assert.equal(video.src, '360.m3u8');
  assert.equal(hls.autoLevelEnabled, false);

  video.videoHeight = 720;
  hls.loadLevel = -1;
  assert.equal(video.src, 'master.m3u8');
  assert.equal(hls.autoLevelEnabled, true);
  assert.deepEqual(switched, [0, 1]);
});

test('gives up once when the picture stops moving, not when paused', (t) => {
  const { hls, video, failures } = setup(t);
  hls.trigger(events.MANIFEST_PARSED);
  wait(t, 60);
  assert.deepEqual(failures, []);

  video.play();
  wait(t, 60);
  assert.deepEqual(failures, ['no progress']);
  assert.equal(video.src, '');
  hls.startLoad();
  assert.equal(hls.started, 1);
});

test('starts automatic quality at the best bitrate', (t) => {
  const { hls, video } = setup(t);
  hls.trigger(events.MANIFEST_PARSED);
  hls.loadLevel = -1;
  const { type } = video.children[0];
  assert.match(decodeURIComponent(type), /"bps":\{"start":720000\}/);
});

test('rejoins live after a long pause but not a short one', (t) => {
  const { hls, video } = setup(t);
  hls.trigger(events.MANIFEST_PARSED);
  const [first] = video.children;
  video.play();
  video.pause();
  wait(t, 5);
  video.play();
  assert.equal(video.children[0], first);

  video.pause();
  wait(t, 20);
  video.play();
  assert.notEqual(video.children[0], first);
  assert.equal(video.src, '720.m3u8');
});

test('gives up when the stream cannot be opened', (t) => {
  const { hls, video, failures } = setup(t);
  hls.trigger(events.MANIFEST_PARSED);
  video.children[0].dispatchEvent(new Event('error'));
  assert.deepEqual(failures, ['cannot open the stream']);
});

test('gives up sooner on a stream that never starts', (t) => {
  const { hls, video, failures } = setup(t);
  hls.trigger(events.MANIFEST_PARSED);
  video.play();
  wait(t, 9);
  assert.deepEqual(failures, ['no progress']);
});

test('allows a playing stream longer to recover', (t) => {
  const { hls, video, failures } = setup(t);
  hls.trigger(events.MANIFEST_PARSED);
  video.play();
  video.currentTime = 5;
  wait(t, 14);
  assert.deepEqual(failures, []);
  wait(t, 3);
  assert.deepEqual(failures, ['no progress']);
});

test('gives up on a media error', (t) => {
  const { hls, video, failures } = setup(t);
  hls.trigger(events.MANIFEST_PARSED);
  video.error = { code: 4 };
  video.dispatchEvent(new Event('error'));
  assert.deepEqual(failures, ['media error 4']);
});

test('releases the video when the player closes', (t) => {
  const { hls, video, failures } = setup(t);
  hls.trigger(events.MANIFEST_PARSED);
  video.play();
  hls.trigger(events.DESTROYING);
  assert.equal(video.src, '');
  wait(t, 60);
  assert.deepEqual(failures, []);
});
