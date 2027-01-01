// webOS sends `webOSRelaunch` instead of reloading when the app is already open.
import {
  getChannelUrl,
  getLaunchChannel,
  getSystemLaunchParams
} from '../utils/launch.js';

document.addEventListener(
  'webOSRelaunch',
  (evt) => {
    const channel = getLaunchChannel(evt.detail ?? getSystemLaunchParams());
    if (channel) {
      window.location.href = getChannelUrl(channel);
    }
  },
  true
);
