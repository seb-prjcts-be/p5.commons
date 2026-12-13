/* Add p5.commons.js after p5.js 2.x and before this file. */
const term = "cyanotype";
let found = null;
const drawer = [
  "File:Photogramme cyanotype.jpg",
  "woodcut moon",
  "botanical illustration fern",
  "cyanotype algae"
];

const element = id => typeof document === "undefined" ? null : document.getElementById(id);
let request;
let lastSurprise = -1;

function setup() {
  const canvas = createCanvas(640, 480);
  if (element("canvas")) canvas.parent("canvas");
  background(241);
  noLoop();
  describe("The last image drawn from Wikimedia Commons.");

  // The link is optional. The same sketch runs in an ordinary p5 project.
  const link = element("surprise");
  if (link) link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void surpriseMe();
  });
  if (typeof location !== "undefined" && location.hash === "#surprise") void surpriseMe();
  else void searchAndDraw(term);
}

function surpriseMe() {
  const step = 1 + Math.floor(Math.random() * (drawer.length - 1));
  lastSurprise = lastSurprise < 0
    ? Math.floor(Math.random() * drawer.length)
    : (lastSurprise + step) % drawer.length;
  return searchAndDraw(drawer[lastSurprise]);
}

async function searchAndDraw(query) {
  request?.abort();
  const controller = new AbortController();
  request = controller;
  say("Looking for " + query + ".");
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const { results: [first] } = await Commons.search(query, {
      limit: 1, width: 640, signal: controller.signal
    });
    if (request !== controller) return;
    if (!first?.preview) {
      say("The first result has no image to draw.");
      return;
    }
    const img = await loadImage(first.preview);
    if (request !== controller) return;
    if (!img?.width || !img?.height) throw new Error("Empty image.");
    const scale = min(width / img.width, height / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    background(241);
    image(img, (width - w) / 2, (height - h) / 2, w, h);
    found = first;
    showCredit(found);
    say("Drawn: " + found.title);
  } catch (error) {
    if (request === controller) {
      say(controller.signal.aborted ? "Commons took too long to reply." : "The image could not be drawn.");
      if (!element("status")) console.error(error);
    }
  } finally {
    clearTimeout(timer);
  }
}

function say(message) {
  const status = element("status");
  if (status) status.textContent = message;
  else console.info(message);
}

function showCredit(item) {
  const credit = element("credit");
  if (!credit) {
    console.info(item.credit);
    return;
  }
  const link = document.createElement("a");
  link.textContent = "File on Commons";
  link.href = item.file;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  credit.replaceChildren(
    [item.attribution || item.author || "Creator not listed", item.sourceCredit, item.license || "Check the licence on Commons"]
      .filter(Boolean).join(" · ") + " · ",
    link
  );
}
