import { marked } from 'marked';
import sanitize from 'sanitize-html';
import { repository } from './releases.mjs';

export const origin = 'https://lynn.rejaka.id';
export const pages = {
  '/': ['Lynn · Entertainment Harness Research Project', 'Meet Lynn, an open-source Windows desktop companion for watching, listening, and chatting.'],
  '/guide': ['Get started with Lynn', 'Install Lynn, connect ChatGPT, share a window, and try entertainment controls on Windows.'],
  '/docs': ['Lynn documentation', 'Account eligibility, screen sharing, local data, and entertainment tool documentation for Lynn.'],
  '/releases': ['Lynn releases and downloads', 'Download Lynn and read the release notes from the official source.'],
};

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[char]);
const links = [['/', 'Home'], ['/guide', 'Guide'], ['/docs', 'Docs'], ['/releases', 'Releases']];
const date = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });
const icon = '<span class="arrow" aria-hidden="true">↓</span>';
const download = release => release?.installer
  ? `<a class="button primary" href="${escape(release.installer)}">Download for Windows ${icon}</a>`
  : '<a class="button primary" href="/releases">See Windows releases →</a>';
const intro = (heading, text) => `<div class="page-intro"><h1>${heading}</h1><p>${text}</p></div>`;

function shell(path, body, preview = false) {
  const [title, description] = pages[path] ?? ['Page not found · Lynn', 'Lynn desktop companion'];
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${origin}${path}"><meta property="og:type" content="website">
<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}">
<meta property="og:site_name" content="Lynn"><meta property="og:image" content="${origin}/media/lynn-social.png">
<meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Lynn’s cat-eared avatar beside the Lynn wordmark and project name">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${origin}/media/lynn-social.png">
<meta property="og:url" content="${origin}${path}"><meta name="theme-color" content="#f8f2f7">
<link rel="icon" href="/media/icon.png" type="image/png" sizes="64x64"><link rel="stylesheet" href="/style.css">
${preview ? '<script type="module" src="/assets/avatar.js"></script>' : ''}
</head><body><a class="skip" href="#main">Skip to content</a>
<header class="masthead"><div class="frame header"><a class="wordmark" href="/" aria-label="Lynn home"><img class="brand-icon" src="/media/icon.png" width="28" height="28" alt="">Lynn<span>.</span></a>
<nav aria-label="Main navigation">${links.map(([href, label]) => `<a href="${href}" ${path === href ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav></div></header>
<main id="main" class="frame">${body}</main>
<footer class="frame footer"><a href="/" class="wordmark">Lynn<span>.</span></a><span>An open-source research project by <a href="https://github.com/REZ3X">REZ3X</a></span><a href="${repository}">GitHub ↗</a></footer></body></html>`;
}

function home(latest) {
  return `<section class="hero">
    <div class="hero-copy">
      <p class="identity">Entertainment Harness Research Project</p>
      <h1>Stay a little<br>longer<span>.</span></h1>
      <p class="lede">Lynn is a desktop companion for what you’re watching, listening to, or doing next.</p>
      <div class="hero-actions">${download(latest)}<a class="text-link" href="/guide">Get started</a></div>
      <p class="release-caption">Windows x64${latest ? ` · Version ${escape(latest.version)}` : ' · Research preview'}</p>
    </div>
    <div class="stage" aria-label="Live avatar preview">
      <div class="stage-top"><span class="stage-lights" aria-hidden="true"><i></i><i></i><i></i></span><span>On Lynn’s desk</span></div>
      <div class="stage-area" data-stage>
        <div class="stage-window" aria-hidden="true"><div></div><div></div></div>
        <div class="stage-shelf" aria-hidden="true"></div>
        <div class="pet" data-pet><p class="pet-speech" data-speech hidden></p><canvas data-avatar aria-label="Lynn’s animated avatar"></canvas></div>
        <p class="stage-fallback" data-fallback>Loading Lynn’s avatar…</p>
      </div>
      <div class="stage-bottom"><span>Live model preview</span><button type="button" data-motion hidden>Pause avatar</button></div>
    </div>
  </section>
  <section class="feature-strip" aria-label="What Lynn does">
    <article><h2>Some company</h2><p>Lynn perches on windows, reacts to you, and occasionally starts the conversation.</p></article>
    <article><h2>Find something to play</h2><p>Ask what’s playing, switch to an entertainment tab, or find a video or track to open.</p></article>
    <article><h2>Share a view</h2><p>Choose a window or display when you want to ask about what you’re watching.</p></article>
  </section>`;
}

function guide() {
  return intro('Meet Lynn', 'Get the Windows preview running and try a few things in chat.') + `<div class="reading">
  <ol class="steps">
    <li><h2>Install Lynn</h2><p>Open <a href="/releases">Releases</a>, download the x64 setup, and run it. Setup installs Lynn for your user account and offers Microsoft Edge WebView2 if needed.</p></li>
    <li><h2>Preview or connect</h2><p>Choose <strong>Preview Lynn on desktop</strong> to see her move and react without signing in. When you’re ready, open the tray menu and choose <strong>Sign in to ChatGPT</strong>. AI features use an eligible ChatGPT Plus or Pro account.</p></li>
    <li><h2>Talk to Lynn</h2><p>Click her avatar to open chat. Drag and release her to move her around, or click her speech bubble to respond. Use <strong>Quiet mode</strong> in the tray for a quieter desktop.</p></li>
    <li><h2>Try an entertainment request</h2><p>Ask “What’s playing?”, “Switch to my YouTube tab”, or “Find jazz on Spotify”. Lynn asks which one if several targets match.</p></li>
    <li><h2>Show her what you’re watching</h2><p>Open <strong>Options → Screen sharing</strong>, select a window or display, and start sharing. Ask “What is this video?” and use <strong>Stop sharing</strong> to end the session.</p></li>
  </ol><p class="aside"><a href="/docs">Read about accounts, screen sharing, and local data →</a></p></div>`;
}

function docs() {
  return intro('Lynn documentation', 'What stays local, what ChatGPT receives, and which controls Lynn can use.') + `<div class="reading docs">
    <section id="account"><h2>Account and plan</h2><p>Lynn’s AI chat and screen comments use Sign in with ChatGPT and require an eligible Plus or Pro account. Model support and plan limits affect file and image inputs. The preview can show the avatar without sign-in.</p><p><a href="https://developers.openai.com/siwc/quickstart">OpenAI sign-in requirements ↗</a></p></section>
    <section id="files"><h2>Files and conversation</h2><p>Attach PNG, JPEG, WebP or PDF files, plain text or subtitles. Lynn reads supported short video clips as still frames. Chat and saved notes are stored locally, and messages and attachments you send are processed by ChatGPT.</p></section>
    <section id="screen"><h2>Screen sharing</h2><p>Sharing starts when you choose a source in the Windows app. Lynn can use snapshots to answer a question or make a short comment. Quiet mode pauses sharing. The snapshots Lynn takes are kept out of local chat storage.</p></section>
    <section id="tools"><h2>Playback and tabs</h2><p>Lynn can open and search supported entertainment sites, use Windows media sessions, and select browser tabs exposed through Windows accessibility. A browser or player may require further interaction to start playback. Advanced users can connect a local MCP client to Lynn.</p></section>
    <section id="source"><h2>Source and development</h2><p>Build Lynn on Windows with Tauri, Rust, and Node.js. The code is MIT-licensed. The bundled avatar is CC0.</p><p><a href="${repository}/blob/main/docs/architecture.md">Desktop architecture ↗</a> · <a href="${repository}/issues">Report an issue ↗</a> · <a href="/media/avatar-credits.md">Avatar credits</a></p></section>
  </div>`;
}

function htmlNotes(markdown) {
  return sanitize(marked.parse(markdown), {
    allowedTags: ['h2', 'h3', 'h4', 'p', 'a', 'ul', 'ol', 'li', 'strong', 'em', 'code', 'pre', 'blockquote', 'hr'],
    allowedAttributes: { a: ['href', 'title'] },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowProtocolRelative: false,
    transformTags: { h1: 'h3', h2: 'h3', h3: 'h4' },
  });
}

function releasesPage(feed) {
  const content = feed.releases.map(release => `<article class="release" id="${escape(release.tag)}">
      <div class="release-meta"><time datetime="${escape(release.date)}">${date.format(release.time)}</time><a href="${escape(release.releaseUrl)}">${escape(release.tag)} on GitHub ↗</a></div>
      <h2>${escape(release.title)}</h2>
      ${release.installer ? `<div class="release-downloads">${download(release)}
      ${release.checksum ? `<a class="text-link" href="${escape(release.checksum)}" aria-label="Windows installer SHA-256">SHA-256</a>` : ''}</div>` : ''}
      ${release.appImage ? `<div class="release-downloads"><a class="button primary" href="${escape(release.appImage)}">Download Linux AppImage ${icon}</a>
      ${release.appImageChecksum ? `<a class="text-link" href="${escape(release.appImageChecksum)}" aria-label="Linux AppImage SHA-256">SHA-256</a>` : ''}</div>` : ''}
      ${!release.installer && !release.appImage ? '<p>No downloads attached to this release.</p>' : ''}
      <div class="notes">${htmlNotes(release.notes)}</div>
    </article>`).join('');
  return intro('Releases', 'Downloads and release notes from the official Lynn desktop repository.') +
    `<div class="reading">${feed.stale ? `<p class="aside">GitHub is temporarily unavailable. <a href="${repository}/releases">View releases on GitHub ↗</a></p>` : ''}
    ${content || `<p class="aside">No published releases are available yet. <a href="${repository}/releases">Check GitHub releases ↗</a></p>`}</div>`;
}

export function render(path, feed = { releases: [] }) {
  const latest = feed.releases.find(release => release.installer);
  if (path === '/') return shell(path, home(latest), true);
  if (path === '/guide') return shell(path, guide());
  if (path === '/docs') return shell(path, docs());
  if (path === '/releases') return shell(path, releasesPage(feed));
  return shell(path, intro('Page not found', 'Return to <a href="/">Lynn’s home page</a>.'));
}
