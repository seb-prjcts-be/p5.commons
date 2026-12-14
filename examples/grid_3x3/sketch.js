let found;

async function setup() {
  createCanvas(600, 600);
  noLoop();
  background(241);

  const cols = 3;
  const cell = width / cols;
  found = await loadCommonsSet("woodcut moon", cols * cols, { width: 400 });
  if (!found.length) return text("No images to draw.", 20, 30);

  found.forEach((img, i) => {
    const x = (i % cols) * cell;
    const y = floor(i / cols) * cell;
    image(img, x + 3, y + 3, cell - 6, cell - 6,
      0, 0, img.width, img.height, CONTAIN);
  });
  describe(found.length + " of " + cols * cols + " images drawn.");
  console.table(found.map(img => img.commons.credit));
}
