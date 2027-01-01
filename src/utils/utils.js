export function getAuthToken() {
  const authTokenMatch = document.cookie.match(/auth-token=([^;]+)/);
  if (authTokenMatch) {
    return `OAuth ${authTokenMatch[1]}`;
  }
}

const NON_CHANNEL_PAGES = ['directory', 'following', 'login', 'search'];

export function getTwitchUsername(url) {
  const match = url.match(/^https?:\/\/([a-z0-9.-]+\.)?twitch\.tv\/(\w+)\/?$/i);
  return match && !NON_CHANNEL_PAGES.includes(match[2].toLowerCase())
    ? match[2]
    : null;
}

/**
 * Rejects when `promise` takes longer than `ms`. webOS 4 and 5 may lack
 * AbortController, so the request itself is left to finish on its own.
 */
export function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out after ${ms} ms`)),
      ms
    );
    promise.then(resolve, reject).then(() => clearTimeout(timer));
  });
}
