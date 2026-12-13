/* Load p5.commons.js after p5.js 2.x and before this sketch. */
const term = "woodcut moon";
let found = null;

async function setup() {
  const canvas = createCanvas(600, 450);
  if (select("#sheet")) canvas.parent("sheet");
  noLoop();
  background(241);

  try {
    const { results } = await Commons.search(term, { limit: 12 });
    const choices = results.filter(item => item.preview);
    const item = choices.length ? random(choices) : null;
    if (!item?.preview) {
      text("No image to draw.", 20, 30);
      return;
    }

    const img = await loadImage(item.preview);
    image(img, 0, 0, width, height, 0, 0, img.width, img.height, CONTAIN);
    found = item;
    describe("Drawn: " + found.title);
    console.info(found.credit);
    document.dispatchEvent(new Event("commons:drawn"));
  } catch (error) {
    text("The image could not be drawn.", 20, 30);
    console.error(error);
  }
}
