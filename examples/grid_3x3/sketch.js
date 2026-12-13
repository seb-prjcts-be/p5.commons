/* Load p5.commons.js after p5.js 2.x and before this sketch. */
const term = "woodcut moon";
let found = [];

async function setup() {
  const canvas = createCanvas(600, 600);
  if (select("#sheet")) canvas.parent("sheet");
  noLoop();
  background(241);

  const cols = 3;
  const fit = CONTAIN; // Try COVER to fill each square.
  const cell = width / cols;
  let candidates;
  try {
    const { results } = await Commons.search(term, { limit: Math.min(cols * cols + 3, 25), width: 400 });
    candidates = results.filter(item => item.preview);
  } catch (error) {
    text("The search did not finish.", 20, 30);
    console.error(error);
    return;
  }

  for (const item of candidates) {
    if (found.length === cols * cols) break;
    try {
      const img = await loadImage(item.preview);
      const i = found.length;
      const x = (i % cols) * cell;
      const y = floor(i / cols) * cell;
      image(img, x + 3, y + 3, cell - 6, cell - 6, 0, 0, img.width, img.height, fit);
      found.push(item);
    } catch (error) {
      console.warn("Could not draw " + item.title, error);
    }
  }
  if (!found.length) text("No images to draw.", 20, 30);
  describe(found.length + " of " + cols * cols + " images drawn.");
  console.table(found.map(({ title, credit }) => ({ title, credit })));
  document.dispatchEvent(new Event("commons:drawn"));
}
