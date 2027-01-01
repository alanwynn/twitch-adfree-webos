import { configRead } from '../config';
import { ENABLE_NATIVE_PLAYER } from '../constants/config.constants';
import { startNativeSession } from '../utils/native_session';
import { getServedPlaylistUrl, isLivePlaylistUrl } from './patch_usher_xhr';

const WEBPACK_CHUNKS = 'webpackChunk_N_E';
// Only the hls.js module contains this.
const HLS_MARKER = 'hlsManifestParsed';
// Set for the rest of the app session once the TV's player fails to start. It
// never does on a network where IPv6 is broken, as it doesn't fall back to IPv4.
const UNUSABLE_KEY = 'taf-native-player-unusable';

function canPlayNatively() {
  return (
    configRead(ENABLE_NATIVE_PLAYER) &&
    !sessionStorage.getItem(UNUSABLE_KEY) &&
    document
      .createElement('video')
      .canPlayType('application/vnd.apple.mpegurl') !== ''
  );
}

/** hls.js sorts the levels from worst to best, and starts on automatic. */
function startInOriginalQuality(hls, events) {
  hls.once(events.MANIFEST_PARSED, () => {
    hls.loadLevel = hls.levels.length - 1;
  });
}

function patchHls(Hls) {
  const { loadSource, attachMedia } = Hls.prototype;
  const videos = new WeakMap();
  const sessions = new WeakMap();

  Hls.prototype.attachMedia = function (media) {
    if (media instanceof HTMLMediaElement) videos.set(this, media);
    return attachMedia.call(this, media);
  };

  Hls.prototype.loadSource = function (url) {
    const video = videos.get(this);
    const previous = sessions.get(this);
    if (previous) {
      previous.stop();
      sessions.delete(this);
    }

    const isLive = isLivePlaylistUrl(url);
    if (isLive && video && canPlayNatively()) {
      sessions.set(
        this,
        startNativeSession({
          hls: this,
          video,
          events: Hls.Events,
          getMasterUrl: () => getServedPlaylistUrl(url),
          onFail: (reason, hadStarted) => {
            console.warn('[TAF] Using the web player instead:', reason);
            if (!hadStarted) sessionStorage.setItem(UNUSABLE_KEY, 'true');
            sessions.delete(this);
            startInOriginalQuality(this, Hls.Events);
            attachMedia.call(this, video);
            loadSource.call(this, url);
            video.play().catch(() => {});
          }
        })
      );
    } else {
      if (previous) attachMedia.call(this, video);
      if (isLive) startInOriginalQuality(this, Hls.Events);
    }
    return loadSource.call(this, url);
  };
}

function patchModules(modules) {
  for (const [id, factory] of Object.entries(modules)) {
    if (String(factory).includes(HLS_MARKER)) {
      modules[id] = function (module, exports, require) {
        factory.call(this, module, exports, require);
        try {
          patchHls(module.exports.default ?? module.exports);
        } catch (err) {
          console.warn('[TAF] Failed to patch hls.js', err);
        }
      };
    }
  }
}

/** Twitch loads hls.js in a webpack chunk, so it is patched as that arrives. */
export function installNativePlayer() {
  const chunks = (window[WEBPACK_CHUNKS] = window[WEBPACK_CHUNKS] || []);
  let push = chunks.push;

  Object.defineProperty(chunks, 'push', {
    configurable: true,
    // webpack replaces `push` with a function that calls the one it found, so
    // each reader must keep the version that was current at the time.
    get: () => {
      const current = push;
      return (...args) => {
        for (const chunk of args) patchModules(chunk[1]);
        return current.apply(chunks, args);
      };
    },
    set: (value) => {
      push = value;
    }
  });
}
