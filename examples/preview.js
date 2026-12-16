// Only the example pages use this file. The sketches run on their own.
const sketchSetup = window.setup;
if (window.frameElement && new URLSearchParams(location.search).has("embed")) {
  const figure = document.querySelector("figure");
  document.body.className = "embedded";
  document.body.replaceChildren(figure);
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "Credits";
  details.append(summary, document.getElementById("credits"));
  figure.querySelector("figcaption").append(details);
}
window.setup = async function () {
  const sheet = document.getElementById("sheet");
  const credits = document.getElementById("credits");
  try {
    await sketchSetup();
    sheet.replaceChildren(document.querySelector("canvas"));
    const images = Array.isArray(found) ? found : found ? [found] : [];
    images.forEach(({ commons: item }, index) => {
      const row = document.createElement("li");
      const link = document.createElement("a");
      link.href = item.file;
      link.textContent = item.title;
      // The full credit is the complete line the page always showed.
      const name = item.attribution || item.author || "Creator not listed";
      const licence = item.license || "Check the licence on Commons";
      const full = ["ID " + item.id, name, item.sourceCredit, licence].filter(Boolean);
      // The short line keeps the creator, unless that text is a long sentence or a link.
      const sentence = name.length > 80 || /https?:\/\//i.test(name) ||
        (/[.!?]$/.test(name) && name.split(/\s+/).length >= 6);
      const short = [sentence ? "See full credit" : name, licence];
      const text = document.createElement("span");
      text.id = "credit-text-" + index;
      const show = open => text.textContent = " · " + (open ? full : short).join(" · ");
      show(false);
      row.append(link, text);
      if (full.join() !== short.join()) {
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "more";
        toggle.textContent = "Read more";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", text.id);
        toggle.onclick = () => {
          const open = toggle.getAttribute("aria-expanded") !== "true";
          show(open);
          toggle.setAttribute("aria-expanded", String(open));
          toggle.textContent = open ? "Show less" : "Read more";
        };
        row.append(" · ", toggle);
      }
      credits.append(row);
    });
    credits.hidden = !images.length;
    reserveHeroSpace();
    addEventListener("resize", reserveHeroSpace);
    document.fonts?.ready.then(reserveHeroSpace);
  } catch (error) {
    document.querySelector("canvas")?.remove();
    sheet.textContent = error.message || "Could not load this image.";
    console.error(error);
  } finally {
    document.dispatchEvent(new Event("sketchready"));
  }
};

// The hero centres its text against the figure, so the figure keeps the height it has
// with every credit open. Opening or closing a credit then moves nothing beside it.
function reserveHeroSpace() {
  const figure = document.querySelector(".hero > figure");
  if (!figure) return;
  figure.style.minHeight = "";
  if (matchMedia("(max-width: 850px)").matches) return;
  const closed = [...figure.querySelectorAll("#credits .more")]
    .filter(button => button.getAttribute("aria-expanded") === "false");
  closed.forEach(button => button.click());
  const height = figure.getBoundingClientRect().height;
  closed.forEach(button => button.click());
  figure.style.minHeight = Math.ceil(height) + "px";
}

// Emphasize the library calls while keeping the copied text unchanged.
function showCode(element, code) {
  const parts = code.split(/("(?:\\.|[^"\\])*"|\bloadCommons(?:Set)?\b|\bCommons\.search\b|\.commons\.\w+|\b(?:async|await|function|const|let|if|for|return|try|catch|true|false)\b)/g);
  element.replaceChildren(...parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const mark = document.createElement(/commons/i.test(part) && !part.startsWith('"') ? "mark" : "span");
    mark.className = part.startsWith('"') ? "string" : "keyword";
    mark.textContent = part;
    return mark;
  }));
}

for (const snippet of document.querySelectorAll("pre code:not(#install)")) {
  showCode(snippet, snippet.textContent);
}

for (const button of document.querySelectorAll("[data-copy]")) {
  const snippet = document.getElementById(button.dataset.copy);
  const label = button.textContent;
  let reset;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(snippet.textContent);
      button.textContent = "Copied";
    } catch {
      window.getSelection().selectAllChildren(snippet);
      button.textContent = "Press Ctrl/Cmd+C";
    }
    clearTimeout(reset);
    reset = setTimeout(() => button.textContent = label, 2000);
  };
}

const source = document.getElementById("source");
if (source) {
  fetch("sketch.js").then(response => {
    if (!response.ok) throw new Error();
    return response.text();
  }).then(code => {
    showCode(source, code);
    document.querySelector('[data-copy="source"]').disabled = false;
  }).catch(() => source.textContent = "Open sketch.js to read the code.");
}
