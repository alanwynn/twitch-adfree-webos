import {
  getChannelUrl,
  getLaunchChannel,
  getSystemLaunchParams
} from './utils/launch.js';

export function handleLaunch() {
  // Use luna-send command to launch the app with a specific channel:
  // Example: luna-send -n 1 -f luna://com.webos.applicationManager/launch '{"id":"twitch.adamffdev.v1", "params":{"channel":"CHANNEL_NAME"}}'
  let channel = getLaunchChannel(getSystemLaunchParams());

  // Fallback to URL parameter
  // Example: npm run launch -- -p '{"channel":"CHANNEL_NAME"}'
  if (!channel) {
    const params = new URLSearchParams(window.location.search);
    channel = params.get('channel') || '';
  }

  window.location.href = getChannelUrl(channel);
}

handleLaunch();
