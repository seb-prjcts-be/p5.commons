# p5.commons

[Run the sketch](./) · [Read sketch.js](sketch.js) · [Version 1](../p5.commons_v1/)

Search Wikimedia Commons from your own p5.js sketch. You get a thumbnail URL, a link to the file page and the credit Commons has for it. No account, key or backend is needed.

## Install

Put `p5.commons.js` in your sketch folder and load it after p5.js 2.x and before `sketch.js`:

```html
<script src="p5.commons.js"></script>
```

Open `sketch.js`, change `term` and run it again. The sketch works without the preview page. The preview uses p5.js 2.3.4 and adds one link, **Surprise me**. It picks a different search from a small drawer. You can change that list too.

## A single image

```js
let found;

async function setup() {
  createCanvas(540, 405);
  background(241);

  const { results } = await Commons.search("cyanotype", { limit: 1 });
  found = results[0] ?? null;

  if (!found?.preview) {
    text("No image to draw.", 20, 30);
    return;
  }

  const img = await loadImage(found.preview);
  const scale = min(width / img.width, height / img.height);
  image(img, 0, 0, img.width * scale, img.height * scale);
  console.info(found.credit);
}
```

`found` keeps the record in the sketch while the page is open. If you already have the URL you want, use `loadImage()` with that URL and keep the credit with it. You do not need another search.

## Small sketches

- [One image](examples/one_image/). Draw an exact file or the first result for a search term.
- [One at random](examples/one_at_random/). Pick one of up to twelve results for the same term.
- [A 3 × 3 grid](examples/grid_3x3/). Place nine images, keeping the whole of each one. Try `COVER` in the sketch to fill the squares.
- [Fill the canvas](examples/fill_the_canvas/). Use the same image as One image and let p5 crop it to the canvas.

Each preview links to its own `sketch.js`. Copy it into a p5.js 2.x sketch with the library loaded. The p5 `image()` call handles `CONTAIN` and `COVER`; the library only searches.

## Search

`Commons.search(query, options)` returns `{ results, next }`. `p5.Commons.search` is the same function if p5.js is already loaded. A regular query looks for bitmap files. A query starting with `File:` looks up an exact name, including an SVG if Commons supplies a thumbnail.

| Option | Default | What it does |
| --- | --- | --- |
| `limit` | 12 | Asks for 1 to 25 candidates per page. There can be fewer usable images. |
| `width` | 640 | Requests a thumbnail with a maximum width and height from 160 to 1600 px. |
| `language` | `en` | Asks for metadata in English or, with `nl`, in Dutch. |
| `signal` | | An optional `AbortSignal`. |
| `cursor` | | Pass the returned `next` back with the same search term for the next page. |

`next` is null when there is no further page. Results include `title`, `preview`, `original`, `file`, image dimensions, `author`, `attribution`, `sourceCredit`, `license`, `licenseURL`, `restrictions` and `credit`. `preview` can be null. The library leaves it empty rather than loading the full image in its place. Failed requests reject the promise; an HTTP error includes `error.status`.

Check the Commons file page before reusing an image. Some files have extra conditions, and not every record has a complete credit.

## Tests

Run `node --test tests/*.test.cjs`. These tests use small fixtures. A live search needs a connection to Wikimedia Commons.

## Related work

[Wikimedia Commons](https://commons.wikimedia.org/) contributors maintain the files and their records. The library uses the MediaWiki [Search](https://www.mediawiki.org/wiki/API:Search) and [Imageinfo](https://www.mediawiki.org/wiki/API:Imageinfo) APIs. [p5.js](https://p5js.org/) draws the thumbnail; [p5.merz](https://github.com/seb-prjcts-be/p5.merz) was a reference for the search, not a dependency.
