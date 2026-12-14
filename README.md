# p5.commons

p5.commons by [Sebastien Vanblaere](https://sebastienvanblaere.be/)

[Showcase](https://seb-prjcts-be.github.io/p5.commons/) · [Try it](https://seb-prjcts-be.github.io/p5.commons/#studio) · [Examples](https://seb-prjcts-be.github.io/p5.commons/#reference) · [Guide](https://seb-prjcts-be.github.io/p5.commons/#guide) · [API](https://seb-prjcts-be.github.io/p5.commons/#api)

```js
async function setup() {
  createCanvas(600, 450);
  noLoop();

  const img = await loadCommons("cyanotype algae");
  if (!img) return text("No image found.", 20, 30);

  image(img, 0, 0, width, height, 0, 0, img.width, img.height, COVER);
  console.info(img.commons.credit);
}
```

Search Wikimedia Commons from a p5.js 2.x sketch and get a `p5.Image`. Draw it, sample pixels, apply filters or use it as a texture. Its Commons record lives on `img.commons`.

## Image metadata

`loadCommons()` keeps the image and its metadata together. Try this inside `async setup()`.

```js
const found = await loadCommons("cyanotype");
if (found) {
  console.info({
    author: found.commons.author,
    date: found.commons.date,
    year: found.commons.year,
    description: found.commons.description
  });
  console.info(found.commons.credit);
  console.info(found.commons.file);
}
```

| Field | Value |
| --- | --- |
| `found.commons.author` | The artist or creator credited on Commons. |
| `found.commons.date` | The creation date as written on Commons. It can be approximate, such as "circa 1850". |
| `found.commons.year` | The first four-digit year in the date as a number, or `null` if unavailable. For "1850–1860" this gives 1850. |
| `found.commons.description` | A plain-text description of the image. Pass `{ language: "nl" }` to request Dutch metadata. |

Missing text is an empty string. Search results expose the same fields directly, such as `results[0].author`.

## Install

In the p5 Web Editor, paste the middle line after p5.js and before your sketch. It loads [p5.commons 0.4.0](CHANGELOG.md) from a fixed commit.

```html
<script src="https://cdn.jsdelivr.net/npm/p5@2.3.4/lib/p5.min.js"></script>
<script src="https://cdn.jsdelivr.net/gh/seb-prjcts-be/p5.commons@6b898c28b29fa49339d15660a877980c9283a5e8/p5.commons.js"></script>
<script src="sketch.js"></script>
```

To keep a local copy, download [p5.commons.js](p5.commons.js) into your project and use `<script src="p5.commons.js"></script>` for the middle line.

Run the sketch above. You need internet access to Commons. No search page, server-side code, API key or account is required. Load images once in async setup or on a user action. Reuse them in draw.

## Choose images in code

```js
// First usable result
const fern = await loadCommons("botanical illustration fern");

// Random pick from the first twelve candidates
const moon = await loadCommons("woodcut moon", { random: true });

// Exact Commons filename
const print = await loadCommons("File:Photogramme cyanotype.jpg");

// Up to nine p5 images, each with its own credit
const tiles = await loadCommonsSet("woodcut moon", 9, { width: 400 });
console.table(tiles.map(img => img.commons.credit));
```

To keep a discovery across runs, copy the exact filename printed by
`console.log("File:" + img.commons.title)` into your next call. Search rankings can change.

[Mirror sketch](sketch.js) · [One image](examples/one_image/sketch.js) · [Random pick](examples/one_at_random/sketch.js) · [Grid](examples/grid_3x3/sketch.js) · [Fill the canvas](examples/fill_the_canvas/sketch.js)

## Instance mode

```js
new p5(p => {
  p.setup = async () => {
    p.createCanvas(480, 480);
    p.noLoop();
    const img = await p.loadCommons("moon crater");
    if (img) p.image(img, 0, 0, p.width, p.height);
  };
});
```

## Loaders

- `loadCommons(queryOrRecord, options)` returns a promise for one image or `null` if there is no preview.
- `loadCommonsSet(query, count, options)` returns a promise for an array of up to 1–25 images. An empty search gives `[]`. The loader tries up to three downloads at once and keeps search order by default.

Both loaders use one page of candidates. They skip missing previews and try the next candidate when a thumbnail fails. If every attempted download fails, the promise rejects. A partially successful set returns the images that loaded. Catch request errors in your sketch if you need a custom fallback.

| Option | Effect |
| --- | --- |
| `random` | Pick without replacement using p5's random generator. Defaults to false. |
| `limit` | Search pool size from 1 to 25. Defaults to the desired count plus three, at least twelve for random picks, capped at 25. |
| `width` | Request a thumbnail bounded in both dimensions, 160–1600 px. Defaults to 640. |
| `language` | Metadata language, `en` by default or `nl`. |
| `signal` | AbortSignal for search. Already-started p5 downloads can finish, but their results are discarded on cancellation. |
| `cursor` | Continue a previous search with the same query. |

## Inspect records before downloading

```js
const { results, next } = await Commons.search("jellyfish", { limit: 8 });
console.table(results.map(({ title, author, license }) => ({ title, author, license })));

const wide = results.find(r => r.preview && r.width > r.height);
if (wide) {
  const img = await loadCommons(wide); // No second search
  image(img, 0, 0);
}

if (next) {
  const page = await Commons.search("jellyfish", { cursor: next, limit: 8 });
  console.table(page.results);
}
```

`Commons.search(query, options)` and `p5.Commons.search` return a promise for `{ results, next }` without downloading images. The default limit is 12. The cursor is null on the last page. Regular searches request bitmaps. A `File:` query looks up an exact file, including SVGs with raster previews. Search errors reject the promise. HTTP errors expose `status` and `retryAfter`.

Each record includes `id`, `title`, `preview`, `original`, `file`, `width`, `height`, `previewWidth`, `previewHeight`, `author`, `date`, `year`, `description`, `attribution`, `sourceCredit`, `license`, `licenseURL`, `attributionRequired`, `restrictions` and `credit`. The loaders never substitute a full original for a missing preview.

Check `img.commons.file` before publishing. The credit combines available metadata and may be incomplete. Keep the record alongside any derivative images you create.

## Development

Run `node --test tests/*.test.cjs` for offline fixture tests. The [live demo](https://seb-prjcts-be.github.io/p5.commons/) reads the same [sketch.js](sketch.js) it runs.

The library uses the MediaWiki [Search](https://www.mediawiki.org/wiki/API:Search) and [Imageinfo](https://www.mediawiki.org/wiki/API:Imageinfo) APIs. [Wikimedia Commons](https://commons.wikimedia.org/) contributors maintain the files and metadata. [p5.merz](https://github.com/seb-prjcts-be/p5.merz) inspired the search implementation.
