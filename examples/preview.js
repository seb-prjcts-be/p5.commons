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

const source = document.getElementById("source");
if (source) {
  fetch("sketch.js").then(response => {
    if (!response.ok) throw new Error();
    return response.text();
  }).then(code => {
    source.textContent = code.trimEnd();
    const copy = document.getElementById("copy");
    copy.disabled = false;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code);
        copy.textContent = "Copied";
      } catch {
        window.getSelection().selectAllChildren(source);
        copy.textContent = "Press Ctrl/Cmd+C";
      }
      setTimeout(() => copy.textContent = "Copy sketch", 2000);
    };
  }).catch(() => source.textContent = "Open sketch.js to read the code.");
}
