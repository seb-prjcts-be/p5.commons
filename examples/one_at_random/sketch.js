let found;

async function setup() {
  createCanvas(600, 450);
  noLoop();
  background(241);

  found = await loadCommons("woodcut moon", { random: true });
  if (!found) return text("No image to draw.", 20, 30);

  image(found, 0, 0, width, height,
    0, 0, found.width, found.height, CONTAIN);
  describe(found.commons.title);
  console.info(found.commons.id);
  console.info(found.commons.credit);
}
