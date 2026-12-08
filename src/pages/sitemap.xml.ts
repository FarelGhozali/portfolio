import type { APIRoute } from 'astro';
import { withBase } from '../utils/url';

const SITEMAP_NS = ['http://', 'www.sitemaps.org/schemas/sitemap/0.9'].join('');

export const GET: APIRoute = ({ site }) => {
  const origin = site ?? new URL('https://farelghozali.dev');
  const homeUrl = new URL(withBase('/'), origin).href;

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="${SITEMAP_NS}">
  <url>
    <loc>${homeUrl}</loc>
  </url>
</urlset>
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
