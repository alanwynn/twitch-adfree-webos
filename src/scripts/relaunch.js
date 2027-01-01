// webOS sends `webOSRelaunch` instead of reloading when the app is already open.
import {
  getChannelUrl,
  getSystemLaunchParams,
  readLaunchParams
} from '../utils/launch.js';

document.addEventListener(
  'webOSRelaunch',
  (evt) => {
    const { channel, hideChat } = readLaunchParams(
      evt.detail ?? getSystemLaunchParams()
    );
    if (channel) {
      window.location.href = getChannelUrl(channel, hideChat);
    }
  },
  true
);
