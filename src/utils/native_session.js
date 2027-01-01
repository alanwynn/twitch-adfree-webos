const WATCHDOG_MS = 1000;
const START_MS = 8000;
const STALL_MS = 15000;
// After a longer pause, playing again rejoins the live broadcast.
const REJOIN_MS = 10000;

/** Index of the level the TV is showing, judged by picture height, or -1. */
export function findLevelByHeight(levels, height) {
  for (let i = levels.length - 1; i >= 0; i--) {
    if (height && levels[i].height === height) return i;
  }
  return -1;
}

/**
 * LG's player starts at the lowest quality and takes about 10 seconds to reach
 * the best one, unless it is told which bitrate to start with. It still adapts.
 */
function getSourceType(startBitrate) {
  const options = {
    option: { adaptiveStreaming: { bps: { start: startBitrate } } }
  };
  return `application/vnd.apple.mpegurl;mediaOption=${encodeURIComponent(
    JSON.stringify(options)
  )}`;
}

/**
 * Plays a live stream with the TV's own player, driven through Twitch's hls.js
 * object. hls.js still loads the list of qualities, but never feeds the video.
 *
 * webOS 4 forces a full garbage collection every 5 seconds while a page feeds
 * video through Media Source Extensions, which freezes the app for over a
 * second each time. Its own player doesn't.
 *
 * `onFail` is called once, after everything is undone, if the TV can't play it.
 * It is told whether the stream had been playing.
 */
export function startNativeSession({
  hls,
  video,
  events,
  getMasterUrl,
  onFail
}) {
  let manualLevel = -1;
  let source = null;
  let watchdog = null;
  let lastTime = -1;
  let lastProgressAt = 0;
  let pausedAt = null;
  let pendingPlay = null;
  const { play } = video;

  const levelUrl = () =>
    manualLevel === -1 ? getMasterUrl() : hls.levels[manualLevel].url[0];

  const currentLevel = () =>
    manualLevel === -1
      ? findLevelByHeight(hls.levels, video.videoHeight)
      : manualLevel;

  const announceLevel = () =>
    hls.trigger(events.LEVEL_SWITCHED, { level: currentLevel() });

  function unload() {
    source = null;
    video.removeAttribute('src');
    video.textContent = '';
  }

  function load() {
    unload();
    source = levelUrl();
    pausedAt = null;
    lastProgressAt = Date.now();

    const element = video.ownerDocument.createElement('source');
    element.src = source;
    element.type = getSourceType(
      Math.max(...hls.levels.map((level) => level.bitrate))
    );
    element.addEventListener('error', () => {
      // A source that was replaced meanwhile can still report an error.
      if (element.parentNode) fail('cannot open the stream');
    });
    video.appendChild(element);
    video.load();
  }

  function resume() {
    if (pausedAt !== null && Date.now() - pausedAt >= REJOIN_MS) load();
    return play.call(video);
  }

  const onPause = () => {
    pausedAt = Date.now();
  };

  function selectLevel(level) {
    manualLevel = level;
    if (source !== null && levelUrl() !== source) {
      const wasPaused = video.paused;
      load();
      if (!wasPaused) resume().catch(() => {});
    }
    announceLevel();
  }

  function checkProgress() {
    if (video.paused || video.currentTime !== lastTime) {
      lastTime = video.currentTime;
      lastProgressAt = Date.now();
    } else if (
      Date.now() - lastProgressAt >=
      (video.currentTime > 0 ? STALL_MS : START_MS)
    ) {
      fail('no progress');
    }
  }

  const onError = () => fail(`media error ${video.error?.code}`);

  function onManifestParsed() {
    // Twitch has already asked to play, so its promise is settled by the TV's
    // player instead of being rejected when the source changes.
    video.play = resume;
    if (hls.media) hls.detachMedia();
    // Start in original quality. hls.js sorts the levels from worst to best.
    manualLevel = hls.levels.length - 1;
    load();
    video.addEventListener('error', onError);
    video.addEventListener('resize', announceLevel);
    video.addEventListener('pause', onPause);
    watchdog = setInterval(checkProgress, WATCHDOG_MS);
    if (pendingPlay) resume().then(pendingPlay.resolve, pendingPlay.reject);
    pendingPlay = null;
  }

  function stop() {
    clearInterval(watchdog);
    hls.off(events.MANIFEST_PARSED, onManifestParsed);
    hls.off(events.DESTROYING, stop);
    video.removeEventListener('error', onError);
    video.removeEventListener('resize', announceLevel);
    video.removeEventListener('pause', onPause);
    delete video.play;
    for (const key of [
      'startLoad',
      'currentLevel',
      'loadLevel',
      'autoLevelEnabled'
    ]) {
      delete hls[key];
    }
    if (source !== null) {
      unload();
      video.load();
    }
  }

  function fail(reason) {
    const hadStarted = video.currentTime > 0;
    stop();
    onFail(reason, hadStarted);
  }

  const level = { configurable: true, get: currentLevel, set: selectLevel };
  Object.defineProperties(hls, {
    startLoad: { configurable: true, value: () => {} },
    currentLevel: level,
    loadLevel: level,
    autoLevelEnabled: { configurable: true, get: () => manualLevel === -1 }
  });
  video.play = () => {
    if (!pendingPlay) {
      pendingPlay = {};
      pendingPlay.promise = new Promise((resolve, reject) => {
        pendingPlay.resolve = resolve;
        pendingPlay.reject = reject;
      });
    }
    return pendingPlay.promise;
  };
  hls.on(events.MANIFEST_PARSED, onManifestParsed);
  hls.on(events.DESTROYING, stop);

  return { stop };
}
