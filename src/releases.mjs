const host = 'github.com';
export const repository = 'https://github.com/REZ3X/lynn-desktop';
const releasePath = '/REZ3X/lynn-desktop/releases';
const endpoint = 'https://api.github.com/repos/REZ3X/lynn-desktop/releases?per_page=100';
const tagFormat = /^v\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/;

function checkedUrl(value, expectedPath) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && url.host === host && url.pathname === expectedPath
        && !url.username && !url.password && !url.search && !url.hash) return url.href;
  } catch {}
  return null;
}

export function readReleases(records) {
  if (!Array.isArray(records)) throw new TypeError('Expected a GitHub release list.');
  return records.flatMap(release => {
    if (!release || release.draft !== false || !tagFormat.test(release.tag_name)) return [];
    const tag = release.tag_name;
    const version = tag.slice(1);
    const releaseUrl = checkedUrl(release.html_url, `${releasePath}/tag/${tag}`);
    const time = Date.parse(release.published_at);
    if (!releaseUrl || !Number.isFinite(time)) return [];
    const assetUrl = name => {
      const asset = release.assets?.find(item => item.name === name && item.state === 'uploaded');
      return asset ? checkedUrl(asset.browser_download_url, `${releasePath}/download/${tag}/${name}`) : null;
    };
    const filename = `Lynn-${version}-windows-x64-setup.exe`;
    const offlineInstaller = `Lynn-${version}-windows-x64-offline-setup.exe`;
    const appImage = `Lynn-${version}-linux-x64.AppImage`;
    return [{
      tag, version, releaseUrl, time, date: new Date(time).toISOString(),
      title: typeof release.name === 'string' && release.name.trim() ? release.name.trim().slice(0, 150) : `Lynn ${version}`,
      notes: typeof release.body === 'string' ? release.body.slice(0, 40_000) : '',
      installer: assetUrl(filename), checksum: assetUrl(`${filename}.sha256`),
      offlineInstaller: assetUrl(offlineInstaller), offlineChecksum: assetUrl(`${offlineInstaller}.sha256`),
      appImage: assetUrl(appImage), appImageChecksum: assetUrl(`${appImage}.sha256`),
      preview: release.prerelease === true,
    }];
  }).sort((first, second) => second.time - first.time);
}

export function releaseFeed({ fetchRelease = fetch, now = Date.now, cacheMs = 180_000, retryMs = 30_000 } = {}) {
  let verified = null;
  let etag;
  let refreshAt = 0;
  let refreshing;
  let snapshot = { releases: [], stale: true };
  return async function getReleases() {
    if (now() >= refreshAt && !refreshing) {
      refreshing = (async () => {
        try {
          const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'lynn-site' };
          if (etag) headers['If-None-Match'] = etag;
          const response = await fetchRelease(endpoint, {headers, signal: AbortSignal.timeout(4500)});
          if (response.status !== 304 || !verified) {
            if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
            verified = readReleases(await response.json());
            etag = response.headers.get('etag') ?? undefined;
          }
          refreshAt = now() + cacheMs;
          return snapshot = { releases: verified, stale: false };
        } catch {
          refreshAt = now() + retryMs;
          return snapshot = { releases: verified ?? [], stale: true };
        } finally {
          refreshing = undefined;
        }
      })();
      return refreshing;
    }
    if (refreshing) return refreshing;
    return snapshot;
  };
}
