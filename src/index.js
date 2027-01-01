import {
  getChannelUrl,
  getSystemLaunchParams,
  readLaunchParams
} from './utils/launch.js';

export function handleLaunch() {
  // Use luna-send command to launch the app with a specific channel:
  // Example: luna-send -n 1 -f luna://com.webos.applicationManager/launch '{"id":"twitch.alanwynn.v1", "params":{"channel":"CHANNEL_NAME"}}'
  const launch = readLaunchParams(getSystemLaunchParams());
  let channel = launch.channel;

  // Fallback to URL parameter
  // Example: npm run launch -- -p '{"channel":"CHANNEL_NAME"}'
  if (!channel) {
    const params = new URLSearchParams(window.location.search);
    channel = params.get('channel') || '';
  }

  window.location.href = getChannelUrl(channel, launch.hideChat);
}

handleLaunch();
