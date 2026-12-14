// Only the example pages use this file. The sketches run on their own.
const sketchSetup = window.setup;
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
      row.append(link, " · " + [item.attribution || item.author || "Creator not listed",
        item.sourceCredit, item.license || "Check the licence on Commons"].filter(Boolean).join(" · "));
      credits.append(row);
    }
    credits.hidden = !images.length;
  } catch (error) {
    document.querySelector("canvas")?.remove();
    sheet.textContent = error.message || "Could not load this image.";
    console.error(error);
  }
};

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
    source.textContent = code;
    document.querySelector('[data-copy="source"]').disabled = false;
  }).catch(() => source.textContent = "Open sketch.js to read the code.");
}
