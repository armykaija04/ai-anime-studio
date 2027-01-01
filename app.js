const form = document.querySelector("#project-form");
const workspace = document.querySelector("#workspace");
const summary = document.querySelector("#project-summary");
const titleOutput = document.querySelector("#workspace-title");
const reset = document.querySelector("#reset-project");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const title = String(data.get("title") || "").trim();
  const premise = String(data.get("premise") || "").trim();
  if (!title || !premise) return;
  const duration = Number(data.get("duration"));
  const language = data.get("language") === "en" ? "English" : "ไทย";
  const subtitleMap = { both: "ไทย + English", th: "ไทยเท่านั้น", en: "English only" };
  titleOutput.textContent = title;
  const values = [
    ["แนวเรื่อง / ไอเดีย", premise],
    ["ความยาวต่อตอน", duration + " นาที"],
    ["เสียงพากย์", language],
    ["คำบรรยาย", subtitleMap[data.get("subtitle")] || "ไทย + English"]
  ];
  summary.replaceChildren(...values.map(([label, value]) => {
    const item = document.createElement("div");
    item.className = "summary-item";
    const small = document.createElement("small");
    small.textContent = label;
    const strong = document.createElement("b");
    strong.textContent = value;
    item.append(small, strong);
    return item;
  }));
  workspace.hidden = false;
  workspace.scrollIntoView({ behavior: "smooth", block: "start" });
});

reset.addEventListener("click", () => {
  form.reset();
  workspace.hidden = true;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}