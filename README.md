# Lynn website

The public site for Lynn, an Entertainment Harness Research Project by REZ3X. It has server-rendered pages for the homepage, setup guide, documentation, and downloads. The interactive homepage avatar loads separately from the text.

Website development is handled by invited collaborators. For Lynn Desktop bug reports, questions, or feedback, use the desktop project. [Report a desktop bug](https://github.com/REZ3X/lynn-desktop/issues/new/choose) · [Lynn Desktop Discussions](https://github.com/REZ3X/lynn-desktop/discussions)

## Run locally

Use Node.js 24 or later.

```sh
npm ci
npm test
npm run build
npm start
```

The server binds to `127.0.0.1:8472` by default. Set `PORT` for a different local port. Deploy behind an HTTPS reverse proxy for `lynn.rejaka.id`. The health route is `/healthz`.

## How releases stay current

Both the homepage and Releases page read published versions from the public [lynn-desktop release API](https://api.github.com/repos/REZ3X/lynn-desktop/releases). The server refreshes the short cache after three minutes on the next visit. It keeps its last verified list during a temporary GitHub outage. Downloads link to the matching Windows x64 standard and offline installers and Linux x64 AppImage. Drafts and assets from other repositories are excluded. Release publishing needs no site redeploy.

## Planned branding for Lynn 0.2.0

Coordinate the website icon refresh with the [Lynn Desktop](https://github.com/REZ3X/lynn-desktop) v0.2.0 release. Use the character artwork rendered from the bundled Lynn model as the common desktop and website icon.

- Replace `public/media/icon.png` and verify the header wordmark on all pages at desktop and mobile sizes.
- Update the favicon declaration in `src/site.mjs` and the `/favicon.ico` fallback in `server.mjs`. Version the asset URL so existing browsers load the new artwork.
- Run the site tests and build, deploy the new artwork, and verify the live header and browser-tab favicon in current and fresh browser sessions. Confirm the latest release links still point to the verified desktop packages.

## Model and license

The site uses the same CC0 avatar as Lynn Desktop. The site's live animation demonstrates the avatar and does not sign in to ChatGPT. [Avatar credits](public/media/avatar-credits.md) · [Code license](LICENSE)
