// The same functions draw the preview and supply the global-mode sketch.
(() => {
  function dots(g, img, n) {
    g.background("#1239bb");
    g.noStroke();
    g.fill("#f7f7f2");
    const cell = g.width / n;
    if (!img.pixels.length) img.loadPixels();
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const u = floor((x + 0.5) * img.width / n);
        const v = floor((y + 0.5) * img.height / n);
        const i = 4 * (v * img.width + u);
        const light = img.pixels[i + 1] / 255;
        g.circle((x + 0.5) * cell, (y + 0.5) * cell,
          cell * sqrt(light));
      }
    }
  }

  function strips(g, img, n) {
    g.background("#1239bb");
    const w = g.width / n;
    for (let i = 0; i < n; i++) {
      const offset = sin(i * 4 * PI / n) * 55;
      const slice = img.width / n;
      g.image(img, i * w, offset, w + 1, g.height,
        i * slice, 0, slice, img.height);
    }
  }

  function tiles(g, img, n) {
    const size = g.width / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        g.push();
        g.translate((x + 0.5) * size, (y + 0.5) * size);
        g.scale(x % 2 ? -1 : 1, y % 2 ? -1 : 1);
        g.image(img, -size / 2, -size / 2, size, size);
        g.pop();
      }
    }
  }

  const modes = {
    dots: [dots, 32, 60, "Sample the green channel at the centre of each cell. Brighter pixels become larger circles. The square root converts brightness to a diameter so the area follows the light."],
    strips: [strips, 24, 80, "Read narrow vertical slices from the image. A sine wave shifts each strip up or down. Change 55 in the sketch to adjust the wave height."],
    tiles: [tiles, 4, 12, "Translate to the centre of each tile. Flip alternating rows and columns with scale(). Push and pop keep each transformation inside one tile."]
  };
  const links = document.querySelectorAll('.top a[href^="#"]:not(.brand)');
  function markSection() {
    const active = Array.from(links).reverse().find(link =>
      document.querySelector(link.hash).getBoundingClientRect().top <= 130);
    for (const link of links) {
      if (link === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  window.addEventListener("scroll", markSection, { passive: true });
  markSection();
  const technique = document.getElementById("technique");
  const density = document.getElementById("density");
  const print = document.getElementById("print");
  let surface;
  function update() {
    const [paint, , , description] = modes[technique.value];
    const n = Number(density.value);
    document.getElementById("density-value").value = n;
    document.getElementById("method").textContent = description;
    const body = paint.toString().split("\n").slice(1, -1)
      .map(line => line.slice(2).replace(/\bg\./g, "")).join("\n");
    const query = found?.commons ? "File:" + found.commons.title : "Anna Atkins cyanotype algae";
    showCode(document.getElementById("live-code"), `async function setup() {
  createCanvas(600, 600);
  noLoop();
  const img = await loadCommons(
    ${JSON.stringify(query)}
  );
  if (!img) return text("No image", 20, 30);
  console.info(img.commons.credit);
  const n = ${n};
${body}
}`);
    if (surface) {
      surface.clear();
      paint(surface, found, n);
      print.setAttribute("aria-label", technique.selectedOptions[0].text + " print of " + found.commons.title);
    }
  }
  technique.onchange = () => {
    const [, initial, max] = modes[technique.value];
    density.max = max;
    density.value = initial;
    update();
  };
  density.oninput = update;
  update();
  document.addEventListener("sketchready", () => {
    if (!found) {
      print.textContent = "The source image couldn’t load. Reload to try again, or copy the sketch to run it later.";
      return;
    }
    surface = createGraphics(600, 600);
    surface.pixelDensity(1);
    print.replaceChildren(surface.canvas);
    surface.canvas.style.display = "block";
    update();
  }, { once: true });
})();
