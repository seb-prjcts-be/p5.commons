let found;

async function setup() {
  createCanvas(640, 640);
  noLoop();

  found = await loadCommons("Anna Atkins cyanotype algae");
  if (!found) return text("No image to draw.", 20, 30);
  console.info(found.commons.credit);
  describe("Four reflections of " + found.commons.title);

  translate(width / 2, height / 2);
  for (let i = 0; i < 4; i++) {
    image(found, 0, 0, width / 2, height / 2,
      0, 0, found.width, found.height, COVER);
    scale(i % 2 === 0 ? -1 : 1, i % 2 === 0 ? 1 : -1);
  }
}
