/* p5.commons 0.5.0 | Wikimedia Commons images for p5.js 2.x
 * p5.commons by Sebastien Vanblaere | https://sebastienvanblaere.be/
 */
(function (root) {
  'use strict';
  const ENDPOINT = 'https://commons.wikimedia.org/w/api.php';
  const fields = 'Artist|DateTimeOriginal|ImageDescription|Credit|Attribution|LicenseShortName|LicenseUrl|AttributionRequired|Restrictions';
  const bounded = (n, min, max, fallback) => Number.isFinite(n) ? Math.min(max, Math.max(min, Math.trunc(n))) : fallback;
  function https(value, hosts) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
        (!hosts || hosts.includes(url.hostname)) ? url.href : null;
    } catch { return null; }
  }
  function plain(value) {
    if (typeof value !== 'string') return '';
    if (typeof document !== 'undefined' && document.implementation) {
      // Parse into an inert template; external media in metadata isn't loaded or inserted.
      const doc = document.implementation.createHTMLDocument('');
      const template = doc.createElement('template');
      template.innerHTML = value;
      template.content.querySelectorAll('script,style,[hidden],.translation:not(:first-child)').forEach(element => element.remove());
      return template.content.textContent.replace(/\s+/g, ' ').trim();
    }
    return value.replace(/<[^>]*>/g, ' ').replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g, match =>
      ({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&nbsp;':' '})[match])
      .replace(/\s+/g, ' ').trim();
  }
  function normalizeRecord(page) {
    const info = page?.imageinfo?.[0];
    if (!info || typeof info.mime !== 'string' || !info.mime.startsWith('image/')) return null;
    const imageHosts = ['upload.wikimedia.org', 'thumb.wikimedia.org'];
    const candidate = https(info.thumburl, imageHosts);
    const original = https(info.url, imageHosts);
    // p5 receives a raster thumbnail for vector files; never fall back to a huge original.
    const preview = candidate;
    const title = page.title.replace(/^File:/i, '');
    const file = https(info.descriptionurl, ['commons.wikimedia.org']) ||
      'https://commons.wikimedia.org/wiki/' + encodeURIComponent(page.title.replace(/ /g, '_'));
    const meta = info.extmetadata ?? {};
    const extract = key => plain(meta[key]?.value);
    const author = extract('Artist'), attribution = extract('Attribution'), sourceCredit = extract('Credit');
    const date = extract('DateTimeOriginal'), description = extract('ImageDescription');
    const year = Number(date.match(/(?:^|\D)(\d{4})(?!\d)/)?.[1]) || null;
    const license = extract('LicenseShortName'), licenseURL = https(meta.LicenseUrl?.value);
    const restrictions = extract('Restrictions');
    return { id: page.pageid, title, preview, original, file, width: info.width ?? null,
      height: info.height ?? null, previewWidth: preview ? (info.thumbwidth ?? null) : null,
      previewHeight: preview ? (info.thumbheight ?? null) : null, author, date, year, description,
      attribution, sourceCredit,
      license, licenseURL, restrictions, attributionRequired: /^(true|yes|1)$/i.test(extract('AttributionRequired')),
      credit: [...new Set([title, attribution || author, sourceCredit, license, licenseURL, file].filter(Boolean))].join(' · ') };
  }
  async function search(query, options = {}) {
    const byId = typeof query === 'number';
    if (byId && (!Number.isSafeInteger(query) || query < 1)) throw new RangeError('Use a positive integer Commons page ID.');
    if (!byId && (typeof query !== 'string' || !query.trim())) throw new TypeError('Enter a search term.');
    const term = byId ? String(query) : query.trim();
    if (term.length > 240) throw new RangeError('Use no more than 240 characters.');
    const exact = byId || /^File:/i.test(term);
    const thumbSize = String(bounded(options.width, 160, 1600, 640));
    const params = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', origin: '*', prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata', iiurlwidth: thumbSize, iiurlheight: thumbSize,
      iiextmetadatafilter: fields, iiextmetadatalanguage: options.language === 'nl' ? 'nl' : 'en'
    });
    if (exact) {
      if (byId) params.set('pageids', term);
      else params.set('titles', 'File:' + term.slice(5));
      params.set('redirects', '1');
    } else {
      params.set('generator', 'search');
      params.set('gsrnamespace', '6');
      params.set('gsrlimit', String(bounded(options.limit, 1, 25, 12)));
      params.set('gsrsearch', term + ' filetype:bitmap');
      if (options.cursor != null) {
        const { offset, token, query: previous } = options.cursor;
        if (previous !== term || !Number.isSafeInteger(offset) || offset < 0 ||
            typeof token !== 'string' || token.length > 100) throw new TypeError('Invalid next page.');
        params.set('continue', token);
        params.set('gsroffset', String(offset));
      }
    }
    const response = await root.fetch(ENDPOINT + '?' + params, { credentials: 'omit', signal: options.signal, headers: { 'Api-User-Agent': 'p5.commons/0.5.0' } });
    if (!response.ok) {
      const error = new Error('Wikimedia Commons returned HTTP ' + response.status + '.');
      error.status = response.status;
      error.retryAfter = response.headers?.get('Retry-After') ?? null;
      throw error;
    }
    const data = await response.json();
    if (data.error) {
      const error = new Error('Wikimedia Commons: ' + (data.error.info || 'the search did not finish.'));
      error.code = data.error.code;
      throw error;
    }
    const results = [...(data.query?.pages ?? [])]
      .sort((a,b) => (a.index ?? Infinity) - (b.index ?? Infinity))
      .filter(p => !p.missing && typeof p.title === 'string').map(normalizeRecord).filter(Boolean);
    const off = data.continue?.gsroffset;
    const next = !exact && Number.isSafeInteger(off) && typeof data.continue?.continue === 'string'
      ? { offset: off, token: data.continue.continue, query: term } : null;
    return { results, next };
  }
  async function loadImages(p, source, count, options) {
    const { signal, random = false } = options;
    signal?.throwIfAborted();
    const limit = options.limit ?? Math.min(25, Math.max(random ? 12 : 1, count + 3));
    const records = typeof source === 'string' || typeof source === 'number'
      ? (await search(source, { ...options, limit })).results
      : [source];
    signal?.throwIfAborted();
    const candidates = records.filter(record =>
      https(record?.preview, ['upload.wikimedia.org', 'thumb.wikimedia.org']));
    const images = [];
    let failure;
    // Load in small waves. Keep rank even when downloads finish out of order.
    while (candidates.length && images.length < count) {
      signal?.throwIfAborted();
      const batch = [];
      while (candidates.length && batch.length < Math.min(3, count - images.length)) {
        const index = random ? Math.floor(p.random(candidates.length)) : 0;
        batch.push(candidates.splice(index, 1)[0]);
      }
      const loaded = await Promise.all(batch.map(async record => {
        try {
          const img = await p.loadImage(record.preview);
          if (!img?.width || !img?.height) throw new Error('Empty image: ' + record.title);
          img.commons = record;
          return img;
        } catch (error) {
          failure = error;
          return null;
        }
      }));
      signal?.throwIfAborted();
      images.push(...loaded.filter(Boolean));
    }
    if (!images.length && failure) throw failure;
    return images;
  }

  function addon(p5, fn) {
    fn.loadCommons = async function (source, options = {}) {
      const [image] = await loadImages(this, source, 1, options);
      return image ?? null;
    };
    fn.loadCommonsSet = async function (query, count, options = {}) {
      if (!Number.isInteger(count) || count < 1 || count > 25) {
        throw new RangeError('Choose a count from 1 to 25.');
      }
      return loadImages(this, query, count, options);
    };
  }
  const api = Object.freeze({ search });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.Commons = api;
  function register(p5) {
    if (typeof p5 === 'function' && !('Commons' in p5)) Object.defineProperty(p5, 'Commons', { value: api, configurable: true });
    if (typeof p5?.registerAddon === 'function') p5.registerAddon(addon);
  }
  register(root.p5);
})(globalThis);
