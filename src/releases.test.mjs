import test from 'node:test';
import assert from 'node:assert/strict';
import { readReleases, releaseFeed } from './releases.mjs';
import { render } from './site.mjs';
import { siteServer } from '../server.mjs';

const root = 'https://github.com/REZ3X/lynn-desktop/releases';
const tag = 'v0.1.18';
const name = 'Lynn-0.1.18-windows-x64-setup.exe';
const official = {
  tag_name: tag, draft: false, name: 'Lynn 0.1.18', published_at: '2026-12-08T10:00:00Z',
  html_url: `${root}/tag/${tag}`, body: '## Changes\n- Preview\n<script>alert(1)</script>',
  assets: [{state: 'uploaded', name, browser_download_url: `${root}/download/${tag}/${name}`}],
};
test('renders published releases and only verified repository assets', () => {
  const releases = readReleases([official, { ...official, draft: true }]);
  assert.equal(releases.length, 1);
  assert.equal(releases[0].installer, official.assets[0].browser_download_url);
  const html = render('/releases', { releases });
  assert.match(html, /Download for Windows/);
  assert.match(html, /<li>Preview<\/li>/);
  assert.doesNotMatch(html, /alert\(1\)/);
  const spoof = {...official, assets: [{...official.assets[0], browser_download_url: 'https://example.org/fake.exe'}]};
  assert.equal(readReleases([spoof])[0].installer, null);
});

test('shows an AppImage only when GitHub publishes the matching official asset', () => {
  const appImage = 'Lynn-0.1.18-linux-x64.AppImage';
  const url = `${root}/download/${tag}/${appImage}`;
  const asset = {state: 'uploaded', name: appImage, browser_download_url: url};
  const releases = readReleases([{ ...official, assets: [...official.assets, asset] }]);
  assert.equal(releases[0].appImage, url);
  assert.match(render('/releases', { releases }), /Download Linux AppImage/);
  const home = render('/', { releases });
  assert.ok(home.includes(`href="${url}">Download Linux AppImage`));
  assert.ok(home.includes(`href="${official.assets[0].browser_download_url}">Download for Windows`));
  assert.match(home, /Windows and Linux x64 · Version 0\.1\.18/);
  const spoof = { ...official, assets: [{ ...asset, browser_download_url: 'https://example.org/fake.AppImage' }] };
  assert.equal(readReleases([spoof])[0].appImage, null);
  assert.doesNotMatch(render('/', { releases: readReleases([spoof, official]) }), /Download Linux AppImage/);
});
test('loads new release content after cache expiry without rebuilding', async () => {
  let time = 0;
  let call = 0;
  const replacement = {...official, name: 'New release notes'};
  const feed = releaseFeed({ now: () => time, cacheMs: 100, fetchRelease: async (_, options) => {
    call += 1;
    if (call === 1) return Response.json([official], { headers: {etag: 'first'} });
    if (call === 2) {
      assert.equal(options.headers['If-None-Match'], 'first');
      return Response.json([replacement], { headers: {etag: 'second'} });
    }
    return new Response('', {status: 503});
  } });
  assert.equal((await feed()).releases[0].title, 'Lynn 0.1.18');
  await feed();
  assert.equal(call, 1);
  time = 101;
  assert.equal((await feed()).releases[0].title, 'New release notes');
  time = 202;
  const stale = await feed();
  assert.equal(stale.stale, true);
  assert.equal(stale.releases[0].title, 'New release notes');
});

test('offers the offline installer separately and only from the matching release', () => {
  const name = 'Lynn-0.1.18-windows-x64-offline-setup.exe';
  const url = `${root}/download/${tag}/${name}`;
  const offline = { state: 'uploaded', name, browser_download_url: url };
  const checksum = { ...offline, name: `${name}.sha256`, browser_download_url: `${url}.sha256` };
  const [release] = readReleases([{ ...official, assets: [...official.assets, offline, checksum] }]);
  assert.match(render('/', { releases: [release] }), /Windows offline installer/);
  assert.ok(render('/releases', { releases: [release] }).includes(`href="${url}.sha256"`));
  assert.equal(readReleases([{ ...official, assets: [{ ...offline, browser_download_url: url.replace(tag, 'v0.1.19') }] }])[0].offlineInstaller, null);
  assert.doesNotMatch(render('/', { releases: readReleases([official]) }), /Windows offline installer/);
  assert.match(render('/guide'), /Playwright extension/);
});

test('header and browser favicon use the same versioned Lynn character artwork', async t => {
  const server = siteServer({ getReleases: async () => ({ releases: [] }) });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}`;
  for (const path of ['/', '/guide', '/docs', '/releases']) {
    const html = await (await fetch(url + path)).text();
    assert.match(html, /rel="icon" href="\/media\/icon\.png\?v=0\.2\.0"/);
    assert.match(html, /class="brand-icon" src="\/media\/icon\.png\?v=0\.2\.0"/);
  }
  const fallback = await fetch(url + '/favicon.ico', { redirect: 'manual' });
  assert.equal(fallback.status, 302);
  assert.equal(fallback.headers.get('location'), '/media/icon.png?v=0.2.0');
  const icon = await fetch(url + fallback.headers.get('location'));
  assert.equal(icon.headers.get('content-type'), 'image/png');
  const data = Buffer.from(await icon.arrayBuffer());
  assert.equal(data.readUInt32BE(16), 64);
  assert.equal(data.readUInt32BE(20), 64);
  assert.ok(data.length > 1000);
  const guide = await (await fetch(url + '/guide')).text();
  assert.doesNotMatch(guide, /Give Lynn a task/);
  const preview = await fetch(url + '/media/previews/lynn-tasks.png');
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get('content-type'), 'image/png');
  const catalog = await fetch(url + '/media/previews/lynn-desktop-v0.2.1.png');
  assert.equal(catalog.status, 200);
  assert.equal(catalog.headers.get('content-type'), 'image/png');
  const screenshot = Buffer.from(await catalog.arrayBuffer());
  assert.equal(screenshot.readUInt32BE(16), 1280);
  assert.equal(screenshot.readUInt32BE(20), 800);
});

test('task guide and homepage feature appear only for a published 0.2.x desktop release', () => {
  const testTag = 'v0.2.0';
  const version = testTag.slice(1);
  const names = [`Lynn-${version}-windows-x64-setup.exe`, `Lynn-${version}-linux-x64.AppImage`];
  const release = {...official, tag_name: testTag, html_url: `${root}/tag/${testTag}`,
    assets: names.map(name => ({state: 'uploaded', name, browser_download_url: `${root}/download/${testTag}/${name}`}))};
  const feed = {releases: readReleases([release])};
  assert.match(render('/guide', feed), /Give Lynn a task/);
  assert.match(render('/guide', feed), /lynn-tasks\.png/);
  assert.match(render('/', feed), /Work through a task/);
  assert.doesNotMatch(render('/guide', {releases: readReleases([official])}), /Give Lynn a task/);
  assert.doesNotMatch(render('/guide', {releases: readReleases([{...release, prerelease: true}])}), /Give Lynn a task/);
});

test('exposes issue reporting and expanded controls only with a complete published 0.2.1 release', () => {
  function release(version, preview = false) {
    const tag = 'v' + version;
    const names = ['Lynn-' + version + '-windows-x64-setup.exe', 'Lynn-' + version + '-linux-x64.AppImage'];
    return {...official, tag_name: tag, html_url: root + '/tag/' + tag, prerelease: preview,
      assets: names.map(name => ({state:'uploaded',name,browser_download_url:root + '/download/' + tag + '/' + name}))};
  }
  const renderGuide = records => render('/guide', {releases:readReleases(records)});
  assert.doesNotMatch(renderGuide([release('0.2.0')]), /Choose <strong>Report an issue/);
  assert.doesNotMatch(renderGuide([release('0.2.1',true)]), /Choose <strong>Report an issue/);
  assert.match(renderGuide([release('0.2.1')]), /Choose <strong>Report an issue/);
  assert.ok(renderGuide([release('0.2.1')]).includes('blob/v0.2.1/docs/agent-tasks.md'));
  assert.match(render('/docs', {releases:readReleases([release('0.2.1')])}), /id="reporting"/);
});

function releaseFor(version) {
  const tag = `v${version}`;
  const names = [
    `Lynn-${version}-windows-x64-setup.exe`,
    `Lynn-${version}-windows-x64-offline-setup.exe`,
    `Lynn-${version}-linux-x64.AppImage`,
  ];
  return {...official, tag_name: tag, html_url: `${root}/tag/${tag}`,
    assets: names.map(name => ({state: 'uploaded', name, browser_download_url: `${root}/download/${tag}/${name}`}))};
}

test('explains Chibi Lynn when all three packages are available in a stable 0.2.2 release', () => {
  const release = releaseFor('0.2.2');
  const published = {releases: readReleases([release])};
  assert.match(render('/', published), /href="\/guide#chibi-lynn"/);
  assert.match(render('/guide', published), /id="chibi-lynn"/);
  assert.match(render('/guide', published), /blob\/v0\.2\.2\/docs\/agent-tasks\.md/);

  for (const record of [
    {...release, prerelease: true},
    {...release, draft: true},
    {...release, assets: release.assets.filter(asset => !asset.name.includes('offline'))},
    releaseFor('0.2.1'),
  ]) {
    const feed = {releases: readReleases([record])};
    assert.doesNotMatch(render('/', feed), /href="\/guide#chibi-lynn"/);
    assert.doesNotMatch(render('/guide', feed), /id="chibi-lynn"/);
  }
});

test('shows MCP and folder instructions only when stable v0.2.3 packages are available', () => {
  const release = releaseFor('0.2.3');
  const feed = {releases: readReleases([release])};
  assert.match(render('/', feed), /href="\/guide#task-access"/);
  const guide = render('/guide', feed);
  assert.match(guide, /id="mcp-connectors"/);
  assert.match(guide, /id="task-folders"/);
  assert.match(guide, /blob\/v0\.2\.3\/docs\/agent-tasks\.md#custom-connectors-and-folders/);
  assert.match(guide, /id="chibi-lynn"/);
  assert.match(guide, /id="browser"/);
  assert.match(render('/docs', feed), /Task access and privacy/);

  for (const record of [
    releaseFor('0.2.2'),
    {...release, prerelease: true},
    {...release, draft: true},
    {...release, assets: release.assets.slice(1)},
  ]) {
    const olderFeed = {releases: readReleases([record])};
    assert.doesNotMatch(render('/', olderFeed), /href="\/guide#task-access"/);
    assert.doesNotMatch(render('/guide', olderFeed), /id="task-access"/);
    assert.doesNotMatch(render('/docs', olderFeed), /Task access and privacy/);
  }
});
