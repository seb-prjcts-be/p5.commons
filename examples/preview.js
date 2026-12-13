/* Keep the credits next to the canvas in the local preview. */
'use strict';
const credits = document.getElementById("credits");
function showCredits() {
  const records = Array.isArray(found) ? found : found ? [found] : [];
  if (!records.length) return;
  credits.replaceChildren();
  for (const item of records) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = item.file;
    a.textContent = item.title;
    li.append(a, " · " + (item.attribution || item.author || "Creator not listed") +
      (item.sourceCredit ? " · " + item.sourceCredit : "") +
      " · " + (item.license || "Check the licence on Commons"));
    credits.append(li);
  }
  credits.hidden = false;

}
document.addEventListener("commons:drawn", showCredits, { once: true });
