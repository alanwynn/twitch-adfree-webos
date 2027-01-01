export const twitchUrl = 'https://lg.tv.twitch.tv/';

/**
 * Reads the channel from webOS launch parameters, which arrive as JSON text on
 * real TVs and as an object in some environments.
 *
 * @param {unknown} launchParams
 * @returns {string} Channel login, or an empty string when none was sent.
 */
export function getLaunchChannel(launchParams) {
  try {
    const params =
      typeof launchParams === 'string'
        ? JSON.parse(launchParams)
        : launchParams;
    return typeof params?.channel === 'string' ? params.channel : '';
  } catch {
    return '';
  }
}

export function getSystemLaunchParams() {
  return (window.webOSSystem || window.PalmSystem)?.launchParams;
}

export function getChannelUrl(channel) {
  return twitchUrl + encodeURIComponent(channel);
}
