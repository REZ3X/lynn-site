import { marked } from 'marked';
import sanitize from 'sanitize-html';
import { repository } from './releases.mjs';

export const origin = 'https://lynn.rejaka.id';
export const pages = {
  '/': ['Lynn · Entertainment Harness Research Project', 'Meet Lynn, an open-source desktop companion for watching, listening, and chatting on Windows and Linux.'],
  '/guide': ['Get started with Lynn', 'Install Lynn on Windows or Linux, connect an AI provider, and try entertainment controls.'],
  '/docs': ['Lynn documentation', 'Account eligibility, screen sharing, local data, and entertainment tool documentation for Lynn.'],
  '/releases': ['Lynn releases and downloads', 'Download Lynn and read the release notes from the official source.'],
};

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[char]);
const links = [['/', 'Home'], ['/guide', 'Guide'], ['/docs', 'Docs'], ['/releases', 'Releases']];
const playwrightExtension = 'https://chromewebstore.google.com/detail/playwright-extension/mmlmfjhmonkocbjadbfplnigmagldckm';
const date = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });
const icon = '<span class="arrow" aria-hidden="true">↓</span>';
const download = (url, label, style = 'primary') => `<a class="button ${style}" href="${escape(url)}">${label} ${icon}</a>`;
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
<link rel="icon" href="/media/icon.png?v=0.2.0" type="image/png" sizes="64x64"><link rel="stylesheet" href="/style.css">
${preview ? '<script type="module" src="/assets/avatar.js"></script>' : ''}
</head><body><a class="skip" href="#main">Skip to content</a>
<header class="masthead"><div class="frame header"><a class="wordmark" href="/" aria-label="Lynn home"><img class="brand-icon" src="/media/icon.png?v=0.2.0" width="28" height="28" alt="">Lynn<span>.</span></a>
<nav aria-label="Main navigation">${links.map(([href, label]) => `<a href="${href}" ${path === href ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav></div></header>
<main id="main" class="frame">${body}</main>
<footer class="frame footer"><a href="/" class="wordmark">Lynn<span>.</span></a><span>An open-source research project by <a href="https://github.com/REZ3X">REZ3X</a></span><a href="${repository}">GitHub ↗</a></footer></body></html>`;
}

function taskReleaseAvailable(releases, patch = 0) {
  return releases.some(release => {
    const [major, minor, revision] = release.version.split('.').map(Number);
    return !release.preview && (major > 0 || major === 0 && (minor > 2 || minor === 2 && revision >= patch))
      && Boolean(release.installer && release.appImage);
  });
}

function completeTaskReleaseAvailable(releases, patch) {
  return taskReleaseAvailable(releases.filter(release => release.offlineInstaller), patch);
}

function home(releases) {
  const windows = releases.find(release => release.installer);
  const linux = releases.find(release => release.appImage);
  const downloads = [
    windows && download(windows.installer, 'Download for Windows'),
    linux && download(linux.appImage, 'Download Linux AppImage', windows ? 'secondary' : 'primary'),
  ].filter(Boolean);
  const versions = windows && linux && windows.version === linux.version
    ? `Windows and Linux x64 · Version ${escape(windows.version)}`
    : [windows && `Windows x64 · Version ${escape(windows.version)}`, linux && `Linux x64 · Version ${escape(linux.version)}`].filter(Boolean).join(' / ');
  return `<section class="hero">
    <div class="hero-copy">
      <p class="identity">Entertainment Harness Research Project</p>
      <h1>Stay a little<br>longer<span>.</span></h1>
      <p class="lede">Lynn is a desktop companion for what you’re watching, listening to, or doing next.</p>
      <div class="hero-actions">${downloads.join('') || '<a class="button primary" href="/releases">See releases →</a>'}<a class="text-link" href="/guide">Get started</a></div>
      <p class="release-caption">${versions || 'Research preview'}</p>
      ${windows?.offlineInstaller ? `<p class="release-caption"><a class="text-link" href="${escape(windows.offlineInstaller)}">Windows offline installer</a></p>` : ''}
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
    ${taskReleaseAvailable(releases)
      ? `<article><h2>Work through a task</h2><p>Use Task mode to give Lynn a goal, follow her plan, and approve actions in your desktop or browser.${completeTaskReleaseAvailable(releases, 2) ? ' Up to two <a href="/guide#chibi-lynn">Chibi Lynn helpers</a> can investigate parts of the task in parallel.' : ''}${completeTaskReleaseAvailable(releases, 3) ? ' <a href="/guide#task-access">Connect MCP tools and choose folders</a> for your tasks.' : ''}</p></article>`
      : '<article><h2>Find something to play</h2><p>Ask what’s playing, switch to an entertainment tab, or find a video or track to open.</p></article>'}
    <article><h2>Share a view</h2><p>Choose a window or display when you want to ask about what you’re watching.</p></article>
  </section>
  <section class="desktop-previews" aria-labelledby="desktop-previews-title">
    <h2 id="desktop-previews-title">Lynn on the desktop</h2>
    <div class="preview-grid">
      <figure class="preview-motion">
        <img src="/media/previews/lynn-screen-edge-loop.gif" alt="A cursor lifts Lynn to the right edge of the screen, where she climbs up and back down" width="1040" height="624" loading="lazy" decoding="async">
        <figcaption>
          <strong>Up the screen edge</strong>
          <p>A choreographed loop showing the pickup and climb motion we’re aiming for.</p>
        </figcaption>
      </figure>
      <figure>
        <img src="/media/previews/lynn-perches.png" alt="Lynn sits on the title bar of a Notes window" width="1040" height="624" loading="lazy" decoding="async">
        <figcaption><strong>A spot to sit</strong><p>Staged preview of window perching. Positioning is still being refined.</p></figcaption>
      </figure>
      <figure>
        <img src="/media/previews/lynn-chats.png" alt="Lynn stands beside her chat drawer with a sample conversation" width="1040" height="624" loading="lazy" decoding="async">
        <figcaption><strong>A quick chat</strong><p>Staged preview of the chat drawer. The layout may differ in the current build.</p></figcaption>
      </figure>
    </div>
  </section>`;
}

function guide(releases) {
  const showChibi = completeTaskReleaseAvailable(releases, 2);
  const showTaskAccess = completeTaskReleaseAvailable(releases, 3);
  const taskGuideTag = showTaskAccess ? 'v0.2.3' : showChibi ? 'v0.2.2' : taskReleaseAvailable(releases, 1) ? 'v0.2.1' : 'v0.2.0';
  return intro('Meet Lynn', 'Get Lynn running and try a few things in chat.') + `<div class="reading">
  <ol class="steps">
    <li><h2>Install Lynn</h2><p>Open <a href="/releases">Releases</a> for the latest downloads.</p><p><strong>Windows x64.</strong> The standard installer downloads WebView2 if it’s missing. Use the offline installer if setup needs to run without internet.</p><p><strong>Linux x64.</strong> Mark the AppImage executable and open it from an X11-capable desktop. Install <code>libsecret-tools</code> and unlock your desktop keyring to save an AI connection.</p></li>
    <li><h2>Preview or connect</h2><p>Choose <strong>Preview Lynn on desktop</strong> to see her move and react without signing in. When you’re ready, choose <strong>Connect AI</strong> from the tray. Use an eligible ChatGPT Plus or Pro account, or create a Gemini authorization key in Google AI Studio and paste it into Lynn. If ChatGPT says your plan is ineligible, you can still connect Gemini.</p></li>
    <li><h2>Talk to Lynn</h2><p>Click her avatar to open chat. Drag and release her to move her around, or click her speech bubble to respond. Use <strong>Quiet mode</strong> in the tray for a quieter desktop.</p><p>When your active AI runs out of usage, Lynn tells you in chat, even if you send only an attachment. Check ChatGPT’s Usage settings or your Gemini API quota, or switch to another connected provider under <strong>Options → Active AI</strong>.</p></li>
    ${taskReleaseAvailable(releases) ? `<li><h2>Give Lynn a task</h2><p>Choose <strong>Task</strong> in chat and describe what you want to accomplish. Lynn can plan several steps and use available tools. Approve each requested action, follow progress, or choose Pause or Stop. ${taskReleaseAvailable(releases, 1) ? 'Ask Lynn to read or interact with approved browser controls, type into native applications, and manage windows. You can allow repeated reads of an exact target for five minutes.' : 'Browser search and playback require the optional Playwright connection below.'} <a href="${repository}/blob/${taskGuideTag}/docs/agent-tasks.md">Task mode guide.</a></p><figure class="task-preview"><img src="/media/previews/lynn-tasks.png" alt="Lynn’s task card with a completed step and a pending application approval" width="328" height="360" loading="lazy"><figcaption>Task interface with a demonstration goal.</figcaption></figure></li>` : ''}
    ${showChibi ? `<li id="chibi-lynn"><h2>How Chibi Lynn helps in Task mode</h2><p>Lynn can assign up to two read-only helpers to investigate separate questions at the same time. For example, one can review tutorial results Lynn already gathered with your approval while another checks whether Blender is installed after you approve the lookup.</p><p>Follow each helper’s assignment, progress, and findings in the task card. Use its <strong>Stop</strong> control to cancel that helper. Lynn checks important findings and asks for your approval before acting on your desktop or browser.</p></li>` : ''}
    ${showTaskAccess ? `<li id="task-access"><h2>Connect tools and folders</h2><p>Open <strong>Chat Options → Task access</strong>. Start a new task to use access you added during an existing run.</p>
      <h3 id="mcp-connectors">Connect a local MCP server</h3><p>Choose <strong>Add MCP connector</strong>. Enter a name, the full path to the server executable, and one argument per line. For a Node server, use the full path to the Node executable and put the server script on its own line in Arguments. Choose <strong>Save connector</strong>, then <strong>Connect</strong>.</p><p>Review the available tools. Use <strong>Refresh tools</strong> to check the list again or <strong>Disconnect</strong> to revoke calls. Connect only software you trust. It runs with your user account. Lynn asks before sending a tool call and shows the exact arguments.</p>
      <h3 id="task-folders">Give Lynn access to a folder</h3><p>Select <strong>Choose folder</strong> and pick a local folder. Turn on <strong>Allow writing</strong> before choosing it if Lynn should create or replace text documents. Lynn asks before sending file contents or directory names to your AI provider and before writing. She checks the saved document after writing.</p><p>Use <strong>Revoke access</strong> to end a folder grant. Folder access also ends when Lynn quits. <a href="${repository}/blob/${taskGuideTag}/docs/agent-tasks.md#custom-connectors-and-folders">Read the full Task access guide.</a></p></li>` : ''}
    <li><h2>Try an entertainment request</h2><p>Ask “What’s playing?”, “Switch to my YouTube tab”, or “Find jazz on Spotify”. Lynn asks which one if several targets match.</p></li>
    <li id="browser"><h2>Connect your browser</h2><p>${taskReleaseAvailable(releases, 1) ? 'The optional Playwright connection lets Lynn navigate, inspect and interact with approved browser tabs, as well as search YouTube and check playback.' : 'The optional Playwright pilot lets Lynn search YouTube, switch tabs, and check playback in Chrome or Edge.'} Install the extension in the profile you want to use, follow Lynn’s local Playwright setup, and approve the tabs you want her to control.</p><p><a href="${playwrightExtension}">Install the Playwright extension ↗</a> · <a href="${repository}/blob/main/docs/playwright-browser.md">Set up browser control ↗</a></p></li>
    ${taskReleaseAvailable(releases, 1) ? '<li id="report"><h2>Report an issue</h2><p>Choose <strong>Report an issue</strong> from Lynn’s tray. Describe what happened and review the public report before submitting. Use the GitHub form for screenshots or screen recordings. Lynn returns a link to the GitHub issue. Reporting needs an internet connection and is available while signed out.</p></li>' : ''}
    <li><h2>Show her what you’re watching on Windows</h2><p>Ask “What’s on my screen?” and choose a window or display. Click <strong>Share and answer</strong> to continue the question. Say <strong>Stop sharing</strong> to end the session. On Linux, attach a screenshot to your message.</p></li>
  </ol><p class="aside"><a href="/docs">Read about accounts, screen sharing, and local data →</a></p></div>`;
}

function docs(releases) {
  return intro('Lynn documentation', 'What stays local, what your AI provider receives, and which controls Lynn can use.') + `<div class="reading docs">
    <section id="account"><h2>Account and plan</h2><p>Lynn can connect to ChatGPT or Gemini. Sign in with ChatGPT uses an eligible Plus or Pro account. Gemini uses your Google AI Studio project’s quota and billing. Use an authorization key, or a standard key restricted to the Gemini API while Google accepts it. If a provider reports a usage limit, Lynn explains it in chat when you send text or a file. The desktop preview can show the avatar without either connection.</p><p><a href="https://developers.openai.com/siwc/quickstart">OpenAI sign-in requirements ↗</a> · <a href="https://ai.google.dev/gemini-api/docs/api-key">Gemini API keys ↗</a> · <a href="https://ai.google.dev/gemini-api/terms">Gemini API terms ↗</a></p></section>
    <section id="files"><h2>Files and conversation</h2><p>Attach PNG, JPEG, WebP or PDF files, plain text or subtitles. Lynn reads supported short video clips as still frames. Chat and saved notes are stored locally. Your active AI provider processes the messages and attachments you send.</p></section>
    ${completeTaskReleaseAvailable(releases, 3) ? '<section id="task-access"><h2>Task access and privacy</h2><p>You choose which local MCP servers and folders Lynn can use. Lynn shows the exact arguments before a connector call and asks before sending file information to your AI provider. Built-in file tools stay inside the folders you select. A custom MCP server runs with your user account and can have broader access.</p><p>Keep secrets out of connector arguments. Disconnect a server or revoke a folder from Chat Options.</p><p><a href="/guide#task-access">Set up MCP servers and folders</a></p></section>' : ''}
    <section id="screen"><h2>Screen sharing</h2><p>Sharing starts when you choose a source in the Windows app. Lynn can use snapshots to answer a question or make a short comment. Quiet mode pauses sharing. The snapshots Lynn takes are kept out of local chat storage.</p></section>
    <section id="tools"><h2>Playback and tabs</h2><p>Lynn can open and search supported entertainment sites, use Windows media sessions, and select browser tabs exposed through Windows accessibility. ${taskReleaseAvailable(releases, 1) ? 'The optional Playwright connection can navigate, inspect and interact with approved tabs in your Chrome or Edge session.' : 'The optional Playwright pilot works with approved YouTube tabs in your existing Chrome or Edge session.'}</p><p><a href="/guide#browser">Connect Playwright to your browser</a></p></section>
    ${taskReleaseAvailable(releases, 1) ? '<section id="reporting"><h2>Issue reporting</h2><p>Reports submitted from Lynn’s tray are published to the project’s public GitHub issue tracker through Lynn Grow. You choose which text and diagnostic excerpts to send. The GitHub form supports media attachments. Keep passwords, API keys, private chats and personal information out of public reports.</p><p><a href="/guide#report">How to report an issue</a></p></section>' : ''}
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
      ${release.installer ? `<div class="release-downloads">${download(release.installer, 'Download for Windows')}
      ${release.checksum ? `<a class="text-link" href="${escape(release.checksum)}" aria-label="Windows installer SHA-256">SHA-256</a>` : ''}</div>` : ''}
      ${release.appImage ? `<div class="release-downloads">${download(release.appImage, 'Download Linux AppImage')}
      ${release.appImageChecksum ? `<a class="text-link" href="${escape(release.appImageChecksum)}" aria-label="Linux AppImage SHA-256">SHA-256</a>` : ''}</div>` : ''}
      ${release.offlineInstaller ? `<div class="release-downloads"><a class="text-link" href="${escape(release.offlineInstaller)}">Windows offline installer ↓</a>
      ${release.offlineChecksum ? `<a class="text-link" href="${escape(release.offlineChecksum)}" aria-label="Windows offline installer SHA-256">SHA-256</a>` : ''}</div>` : ''}
      ${!release.installer && !release.appImage && !release.offlineInstaller ? '<p>No downloads attached to this release.</p>' : ''}
      <div class="notes">${htmlNotes(release.notes)}</div>
    </article>`).join('');
  return intro('Releases', 'Downloads and release notes from the official Lynn desktop repository.') +
    `<div class="reading">${feed.stale ? `<p class="aside">GitHub is temporarily unavailable. <a href="${repository}/releases">View releases on GitHub ↗</a></p>` : ''}
    ${content || `<p class="aside">No published releases are available yet. <a href="${repository}/releases">Check GitHub releases ↗</a></p>`}</div>`;
}

export function render(path, feed = { releases: [] }) {
  if (path === '/') return shell(path, home(feed.releases), true);
  if (path === '/guide') return shell(path, guide(feed.releases));
  if (path === '/docs') return shell(path, docs(feed.releases));
  if (path === '/releases') return shell(path, releasesPage(feed));
  return shell(path, intro('Page not found', 'Return to <a href="/">Lynn’s home page</a>.'));
}
