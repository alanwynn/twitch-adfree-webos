import { configRead } from '../config';
import {
  MAX_PROXY_SERVERS,
  PROXY_SERVER_KEYS,
  USE_CUSTOM_PROXY
} from '../constants/config.constants';
import { installNativePlayer } from './native_player';
import patchAmazonWorkerSource from './patch_amazon_worker.js?source';
import { installUsherXhrPatch } from './patch_usher_xhr';

// Fix for "Pulsar" hls.js player used on lg.tv.twitch.tv
installUsherXhrPatch();
installNativePlayer();

(function () {
  // From vaft script (https://github.com/pixeltris/TwitchAdSolutions/blob/master/vaft/vaft.user.js#L299)
  function getWasmWorkerJs(twitchBlobUrl) {
    let req = new XMLHttpRequest();
    req.open('GET', twitchBlobUrl, false);
    req.overrideMimeType('text/javascript');
    req.send();
    return req.responseText;
  }

  const oldWorker = window.Worker;

  window.Worker = class Worker extends oldWorker {
    constructor(workerUrl, options) {
      const url = String(workerUrl);
      const workerString = getWasmWorkerJs(url.replace(/'/g, '%27'));

      // Only the Amazon IVS player loads its code with importScripts. Others,
      // such as the hls.js worker, don't need the patch.
      if (url.startsWith('blob:') && !workerString.includes('importScripts')) {
        super(workerUrl, options);
        return;
      }

      const useProxy = configRead(USE_CUSTOM_PROXY);
      const proxyServers = PROXY_SERVER_KEYS.map((key) => configRead(key))
        .filter((value) => typeof value === 'string' && value.trim() !== '')
        .map((value) => value.trim())
        .slice(0, MAX_PROXY_SERVERS);

      const blobUrl = URL.createObjectURL(
        new Blob([
          `
            var useProxy = ${JSON.stringify(useProxy)};
            var proxyServers = ${JSON.stringify(proxyServers)};

            ${patchAmazonWorkerSource}

            ${workerString}
        `
        ])
      );
      super(blobUrl, options);
    }
  };
})();

/**
 * Force babel to interpret this file as ESM so it
 * polyfills with ESM imports instead of CommonJS.
 */
export {};
