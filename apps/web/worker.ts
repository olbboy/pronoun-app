interface Env {
  ASSETS: {
    fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/audio/')) {
      return env.ASSETS.fetch(request);
    }

    // Fetch full asset without Range header so ASSETS reliably serves 200 with full body
    const assetRes = await env.ASSETS.fetch(new Request(request.url, { method: 'GET' }));
    if (!assetRes.ok) {
      return assetRes;
    }

    // Non-MP3 metadata files (manifest.json, catalog.json) must never be cached as immutable
    if (!url.pathname.endsWith('.mp3')) {
      const headers = new Headers(assetRes.headers);
      headers.set('Cache-Control', 'no-cache');
      return new Response(request.method === 'HEAD' ? null : assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers,
      });
    }

    // MP3 studio clips: serve spec-compliant HTTP 206 Partial Content for iOS/iPadOS Safari AVPlayer
    const buf = await assetRes.arrayBuffer();
    const total = buf.byteLength;

    const headers = new Headers();
    headers.set('Content-Type', 'audio/mpeg');
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    const etag = assetRes.headers.get('etag');
    if (etag) {
      headers.set('ETag', etag);
    }

    const rangeHeader = request.headers.get('range');
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
      if (!match) {
        headers.set('Content-Range', `bytes */${total}`);
        return new Response(null, { status: 416, headers });
      }

      const [, startStr = '', endStr = ''] = match;
      let start: number;
      let end: number;

      if (startStr === '' && endStr !== '') {
        // Suffix byte range: bytes=-N
        const suffixLen = Number(endStr);
        if (!Number.isFinite(suffixLen) || suffixLen <= 0) {
          headers.set('Content-Range', `bytes */${total}`);
          return new Response(null, { status: 416, headers });
        }
        start = Math.max(0, total - suffixLen);
        end = total - 1;
      } else {
        start = startStr ? Number(startStr) : 0;
        end = endStr ? Math.min(total - 1, Number(endStr)) : total - 1;
      }

      if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= total || start > end) {
        headers.set('Content-Range', `bytes */${total}`);
        return new Response(null, { status: 416, headers });
      }

      const chunk = buf.slice(start, end + 1);
      headers.set('Content-Range', `bytes ${start}-${end}/${total}`);
      headers.set('Content-Length', String(chunk.byteLength));
      return new Response(request.method === 'HEAD' ? null : chunk, {
        status: 206,
        headers,
      });
    }

    headers.set('Content-Length', String(total));
    return new Response(request.method === 'HEAD' ? null : buf, {
      status: 200,
      headers,
    });
  },
};
