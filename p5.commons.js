/* p5.commons 0.2.0 | Wikimedia Commons search for p5.js */
(function (root) {
  'use strict';
  const ENDPOINT = 'https://commons.wikimedia.org/w/api.php';
  const fields = 'Artist|Credit|Attribution|LicenseShortName|LicenseUrl|AttributionRequired|Restrictions';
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
  function normalize(page) {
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
    const license = extract('LicenseShortName'), licenseURL = https(meta.LicenseUrl?.value);
    const restrictions = extract('Restrictions');
    return { id: page.pageid, title, preview, original, file, width: info.width ?? null,
      height: info.height ?? null, previewWidth: preview ? (info.thumbwidth ?? null) : null,
      previewHeight: preview ? (info.thumbheight ?? null) : null, author, attribution, sourceCredit,
      license, licenseURL, restrictions, attributionRequired: /^(true|yes|1)$/i.test(extract('AttributionRequired')),
      credit: [...new Set([title, attribution || author, sourceCredit, license, licenseURL, file].filter(Boolean))].join(' · ') };
  }
  async function search(query, options = {}) {
    if (typeof query !== 'string' || !query.trim()) throw new TypeError('Enter a search term.');
    const term = query.trim();
    if (term.length > 240) throw new RangeError('Use no more than 240 characters.');
    const exact = /^File:/i.test(term);
    const width = String(bounded(options.width, 160, 1600, 640));
    const params = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', origin: '*', prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata', iiurlwidth: width, iiurlheight: width,
      iiextmetadatafilter: fields, iiextmetadatalanguage: options.language === 'nl' ? 'nl' : 'en'
    });
    if (exact) {
      params.set('titles', 'File:' + term.slice(5));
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
    const response = await root.fetch(ENDPOINT + '?' + params, { credentials: 'omit', signal: options.signal, headers: { 'Api-User-Agent': 'p5.commons/0.2.0' } });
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
      .filter(p => !p.missing && typeof p.title === 'string').map(normalize).filter(Boolean);
    const off = data.continue?.gsroffset;
    const next = !exact && Number.isSafeInteger(off) && typeof data.continue?.continue === 'string'
      ? { offset: off, token: data.continue.continue, query: term } : null;
    return { results, next };
  }
  const api = Object.freeze({ search });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.Commons = api;
  function register(p5) {
    if (typeof p5 === 'function' && !('Commons' in p5)) Object.defineProperty(p5, 'Commons', { value: api, configurable: true });
  }
  register(root.p5);
})(globalThis);

