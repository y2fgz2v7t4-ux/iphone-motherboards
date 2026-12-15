const $ = s => document.querySelector(s);
const { SHOP, PRODUCTS } = window, base = document.body.dataset.base, MAX_QTY = 20;
const byId = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const rand = n => "R" + String(n).replace(/\B(?=(\d{3})+$)/g, ",");

// Saved orders are checked on load, since stored data can be stale or edited.
let cart = {};
try {
  for (const [id, q] of Object.entries(JSON.parse(localStorage.getItem("board-order")) || {}))
    if (Object.hasOwn(byId, id) && Number.isInteger(q) && q > 0) cart[id] = Math.min(q, MAX_QTY);
} catch { cart = {}; }

function render() {
  const ids = Object.keys(cart);
  $("#count").textContent = ids.reduce((t, id) => t + cart[id], 0);
  $("#total").textContent = rand(ids.reduce((t, id) => t + byId[id].price * cart[id], 0));
  $("#summary").hidden = !ids.length;
  $("#lines").innerHTML = ids.map(id => `<div class="line"><img src="${base}img/phones/${id}-in.svg" alt="" width="40" height="80">
    <div><b>iPhone ${byId[id].model} motherboard</b><span>${byId[id].gb}GB, ${rand(byId[id].price)} each</span>
    <div class="qty"><button type="button" data-step="-1" data-id="${id}" aria-label="One less iPhone ${byId[id].model} motherboard">−</button><span>${cart[id]}</span><button type="button" data-step="1" data-id="${id}" aria-label="One more iPhone ${byId[id].model} motherboard">+</button></div></div></div>`).join("")
    || `<p>Nothing added yet. <a href="${base}shop.html">See all motherboards</a></p>`;
  $("#send").textContent = SHOP.whatsapp ? "Send order on WhatsApp" : "Copy order";
  $("#sendNote").textContent = "";
  try { localStorage.setItem("board-order", JSON.stringify(cart)); } catch { /* private mode: order lasts for this page */ }
}
function change(id, by) {
  const q = Math.min((cart[id] || 0) + by, MAX_QTY);
  if (q > 0) cart[id] = q; else delete cart[id];
  render();
}
const orderText = () => `Hi ${SHOP.name}, I would like to order:\n` + Object.keys(cart).map(id =>
  `${cart[id]} x iPhone ${byId[id].model} motherboard, ${byId[id].gb}GB, ${rand(byId[id].price * cart[id])}`).join("\n") + `\nTotal: ${$("#total").textContent}`;

document.addEventListener("click", e => {
  if (e.target.matches("dialog")) return e.target.close();
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.add) { change(b.dataset.add, 1); $("#order").showModal(); }
  if (b.dataset.step) change(b.dataset.id, +b.dataset.step);
  if (b.matches(".close")) b.closest("dialog").close();
  if (b.id === "openOrder") $("#order").showModal();
});
$("#send").addEventListener("click", async () => {
  if (SHOP.whatsapp) return window.open(`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(orderText())}`, "_blank", "noopener");
  try { await navigator.clipboard.writeText(orderText()); $("#sendNote").textContent = "Order copied."; }
  catch { $("#sendNote").textContent = "Could not copy the order. Please try again."; }
});

// Home: price finder
if ($("#finder")) {
  const show = () => { const p = byId[$("#model").value]; $("#fGb").textContent = p.gb + "GB"; $("#fPrice").textContent = rand(p.price); };
  $("#model").addEventListener("change", show); show();
  $("#finder").addEventListener("submit", e => { e.preventDefault(); location.href = `boards/iphone-${$("#model").value}.html`; });
}

// Home: the window that shows the motherboards follows the pointer, after one sweep on load
const scan = $("#scan");
if (scan) {
  const set = x => scan.style.setProperty("--x", Math.max(0, Math.min(100, x)));
  let frame;
  scan.addEventListener("pointermove", e => { cancelAnimationFrame(frame); const r = scan.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); });
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let t0;
    const step = t => { t0 ??= t; const k = Math.min((t - t0) / 2400, 1), ease = 1 - (1 - k) ** 3; set(4 + 46 * ease); if (k < 1) frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
  }
}
// Model page: slide to look inside
if ($("#reveal")) $("#reveal").addEventListener("input", e => $(".phone.big").style.setProperty("--cut", e.target.value + "%"));
render();
