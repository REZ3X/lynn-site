import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, extname } from 'node:path';
import { releaseFeed } from './src/releases.mjs';
import { origin, pages, render } from './src/site.mjs';

const publicDir = fileURLToPath(new URL('./public/', import.meta.url));
const contentTypes = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.gif': 'image/gif', '.vrm': 'model/gltf-binary', '.md': 'text/plain; charset=utf-8',
};
const staticPath = /^\/(?:style\.css|assets\/[a-zA-Z0-9_.-]+\.js|media\/(?:icon\.png|lynn-social\.png|lynn\.vrm|avatar-credits\.md|previews\/lynn-(?:perches\.png|chats\.png|tasks\.png|desktop-v0\.2\.1\.png|screen-edge-loop\.gif)))$/;
const sitemap = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.keys(pages).map(path => `<url><loc>${origin}${path}</loc></url>`).join('')}</urlset>`;
const baselineHeaders = {
  'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; img-src 'self' blob: data:; script-src 'self'; style-src 'self'; connect-src 'self' blob: data:; worker-src 'self' blob:",
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
};

export function siteServer({ getReleases = releaseFeed() } = {}) {
  return createServer(async (req, res) => {
    const send = (status, body, type, cache = 'no-store') => {
      res.writeHead(status, { ...baselineHeaders, 'Content-Type': type, 'Cache-Control': cache });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    try {
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        return send(405, 'Method not allowed', 'text/plain');
      }
      const path = new URL(req.url, origin).pathname;
      if (path.length > 1 && path.endsWith('/') && Object.hasOwn(pages, path.slice(0, -1))) {
        res.writeHead(308, {Location: path.slice(0, -1)});
        return res.end();
      }
      if (path === '/healthz') return send(200, 'ok\n', 'text/plain');
      if (path === '/favicon.ico') {
        res.writeHead(302, {Location: '/media/icon.png?v=0.2.0', 'Cache-Control': 'public, max-age=300'});
        return res.end();
      }
      if (path === '/robots.txt') return send(200, `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`, 'text/plain', 'public, max-age=3600');
      if (path === '/sitemap.xml') return send(200, sitemap, 'application/xml', 'public, max-age=3600');
      if (staticPath.test(path)) {
        try {
          const file = await readFile(join(publicDir, path));
          return send(200, file, contentTypes[extname(path)], 'public, max-age=300');
        } catch {
          return send(404, 'File not found', 'text/plain');
        }
      }
      if (!Object.hasOwn(pages, path)) return send(404, render('/404'), 'text/html; charset=utf-8');
      const feed = ['/', '/guide', '/docs', '/releases'].includes(path) ? await getReleases() : { releases: [] };
      return send(200, render(path, feed), 'text/html; charset=utf-8', 'public, max-age=45, stale-while-revalidate=60');
    } catch {
      if (!res.headersSent) send(500, 'The page is temporarily unavailable.', 'text/plain');
      else res.end();
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT ?? 8472);
  siteServer().listen(port, '127.0.0.1', () => console.log(`Lynn is listening on 127.0.0.1:${port}`));
}
