# Twitch AdFree

Twitch for LG webOS TVs, without the ads. Live streams play in the TV's own video player at the original quality, and channel points are claimed while you watch.

This is a modified version of Twitch AdFree 1.6.6, changed since January 2027. The app itself builds on [youtube-webos](https://github.com/webosbrew/youtube-webos).

## What's changed since the fork

**Playback**

- Live streams play in the TV's own player. webOS forces a full memory clean-up every 5 seconds while a web page feeds it video, and the picture froze each time. On a webOS 5 TV, the old player froze 16 times in 80 seconds. The new one didn't freeze in the same kind of test.
- If the TV's player can't start or stops, the app goes back to the web player by itself.
- Streams start at the original quality instead of working up to it. You can still pick another quality in Twitch's menu.
- Live streams are requested the way an embedded player asks for them, which has been free of ads in testing. The old ad blocking is still there as a backup.

**Launching**

- Opening the app with a channel name goes to that channel, whether the app was closed or already running.

**Safety**

- Chat messages and notifications are shown as plain text, so nobody can slip HTML into the page through chat.
- All code ships inside the app. Nothing is downloaded and run when it starts.
- Third-party proxies are off by default, and have a time limit if you turn them on.

**Removed or turned off**

- 7TV and BTTV emotes are gone.
- The chat overlay is still available, but off by default.

**Identity**

- The app ID is now `twitch.alanwynn.v1`, so the Homebrew store can't replace it with another version. The TV treats it as a separate app. If you have the original installed, remove it before signing in to this one, because removing it also deletes the Twitch sign-in and settings they share.

## Features

- **Ad Blocking:** Avoids ads on live streams, and mutes and hides any that get through
- **Native Playback:** Plays live streams in the TV's own player at the original quality
- **Channel Points:** Automatically claims community points during streams
- **Sub-only VODs:** View subscriber-only VODs without a subscription
- **Performance:** Disable animations to improve performance on lower-end devices
- **Auto-Accept:** Automatically reject cookies and accept mature content banner
- **Chat Overlay (off by default):** Display chat as a transparent overlay on top of the video with customizable position, size, and font settings
- **Status Messages:** Optional notifications for blocked ads and claimed channel points
- **Navigation Shortcuts:** Navigate through top navigation using number keys:
  - 1️⃣ — Home
  - 2️⃣ — Following
  - 3️⃣ — Browse
  - 4️⃣ — Search

**Note:** Configuration screen can be opened by pressing 🟩 GREEN button on the remote.

## Screenshots

![Settings Screen](screenshots/settings.png)

## Installation

There are no prebuilt downloads yet, so [build the `.ipk`](#building) first. Then install it with either:

- [Device Manager](https://github.com/webosbrew/dev-manager-desktop)
- [webOS TV CLI tools](https://webostv.developer.lge.com/develop/tools/cli-installation): `ares-install twitch.alanwynn.v1_1.6.6_all.ipk` (for webOS CLI tools configuration see below)

## Configuration

Configuration screen can be opened by pressing 🟩 GREEN button on the remote.

### Autostart

In order to autostart an application the following command needs to be executed
via SSH or Telnet:

```sh
luna-send-pub -n 1 'luna://com.webos.service.eim/addDevice' '{"appId":"twitch.alanwynn.v1","pigImage":"","mvpdIcon":""}'
```

This will make "Twitch AdFree" display as an eligible input application (next
to HDMI/Live TV, etc...), and, if it was the last selected input, it will be
automatically launched when turning on the TV.

This will also greatly increase startup performance, since it will be runnning
constantly in the background, at the cost of increased idle memory usage.
(so far, relatively unnoticable in normal usage)

In order to disable autostart run this:

```sh
luna-send-pub -n 1 'luna://com.webos.service.eim/deleteDevice' '{"appId":"twitch.alanwynn.v1"}'
```

## Building

- Clone the repository

```sh
git clone https://github.com/alanwynn/twitch-adfree-webos.git
```

- Enter the folder and build the App, this will generate a `*.ipk` file.

```sh
cd twitch-adfree-webos

# Install dependencies (need to do this only when updating local repository / package.json is changed)
npm install

npm run build && npm run package
```

## Development TV setup

### Configuring webOS TV CLI tools with Developer Mode App

This is partially based on: https://webostv.developer.lge.com/develop/getting-started/developer-mode-app

- Install Developer Mode app from Content Store
- Enable developer mode, enable keyserver
- Download TV's private key: `http://TV_IP:9991/webos_rsa`
- Configure the device using `ares-setup-device` (`-a` may need to be replaced with `-m` if device named `webos` is already configured)
  - `PASSPHRASE` is the 6-character passphrase printed on screen in developer mode app

```sh
ares-setup-device -a webos -i "username=prisoner" -i "privatekey=/path/to/downloaded/webos_rsa" -i "passphrase=PASSPHRASE" -i "host=TV_IP" -i "port=9922"
```

- Modify device info:

```sh
ares-setup-device --modify emulator --info "host=TV_IP"
```

### Configuring webOS TV CLI tools with Homebrew Channel / root

- Enable sshd in Homebrew Channel app
- Generate ssh key on developer machine (`ssh-keygen`)
- Copy the public key (`id_rsa.pub`) to `/home/root/.ssh/authorized_keys` on TV
- Configure the device using `ares-setup-device` (`-a` may need to be replaced with `-m` if device named `webos` is already configured)

```sh
ares-setup-device -a webos -i "username=root" -i "privatekey=/path/to/id_rsa" -i "passphrase=SSH_KEY_PASSPHRASE" -i "host=TV_IP" -i "port=22"
```

## Installation

```
npm run deploy
```

## Launching

- The app will be available in the TV's app list or launch it using ares-cli.

```sh
npm run launch
```

### Launching directly to a specific channel

You can launch the app and navigate directly to a specific Twitch channel using the `channel` parameter.

#### Using luna-send (SSH/Telnet)

Connect to your TV via SSH or Telnet and run:

```sh
luna-send -n 1 -f luna://com.webos.applicationManager/launch '{"id":"twitch.alanwynn.v1","params":{"channel":"CHANNEL_NAME"}}'
```

Add `"chat":false` to open the stream with chat hidden. The yellow button brings it back. This needs Twitch to be in English.

#### Using URL parameter (Development)

If you're testing locally or via CLI:

```sh
npm run launch -- -p '{"channel":"CHANNEL_NAME"}'
```

## Build, deploy and launch

The following one-liner is convenient for debugging because it chains together all the essential steps — building, packaging, deploying, and launching — into a single command:

```sh
pnpm run build && pnpm run package && pnpm run deploy && pnpm run launch
```

## License

[GPL-3.0](LICENSE)
