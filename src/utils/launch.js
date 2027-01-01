export const twitchUrl = 'https://lg.tv.twitch.tv/';

/**
 * Reads webOS launch parameters, which arrive as JSON text on real TVs and as
 * an object in some environments.
 *
 * @param {unknown} launchParams
 * @returns {{ channel: string, hideChat: boolean }} `channel` is empty when
 * none was sent. Chat is only hidden when `chat` is exactly `false`.
 */
export function readLaunchParams(launchParams) {
  let params;
  try {
    params =
      typeof launchParams === 'string'
        ? JSON.parse(launchParams)
        : launchParams;
  } catch {
    // Broken parameters count as none
  }
  return {
    channel: typeof params?.channel === 'string' ? params.channel : '',
    hideChat: params?.chat === false
  };
}

export function getSystemLaunchParams() {
  return (window.webOSSystem || window.PalmSystem)?.launchParams;
}

/**
 * The chat choice goes in the address so it survives the page load. It can't be
 * a #hash, because changing only that doesn't reload a channel that's open.
 */
export function getChannelUrl(channel, hideChat = false) {
  return (
    twitchUrl + encodeURIComponent(channel) + (hideChat ? '?chat=off' : '')
  );
}

export function shouldHideChat(search) {
  return new URLSearchParams(search).get('chat') === 'off';
}
