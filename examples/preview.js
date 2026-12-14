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
    for (const { commons: item } of images) {
      const row = document.createElement("li");
      const link = document.createElement("a");
      link.href = item.file;
      link.textContent = item.title;
      row.append(link, " · " + ["ID " + item.id, item.attribution || item.author || "Creator not listed",
        item.sourceCredit, item.license || "Check the licence on Commons"].filter(Boolean).join(" · "));
      credits.append(row);
    }
    credits.hidden = !images.length;
  } catch (error) {
    document.querySelector("canvas")?.remove();
    sheet.textContent = error.message || "Could not load this image.";
    console.error(error);
  } finally {
    document.dispatchEvent(new Event("sketchready"));
  }
};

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
