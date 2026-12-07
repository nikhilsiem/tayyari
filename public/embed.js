/* Brightor: put a teacher's AI on any website.
 *   <script src="https://YOUR-BRIGHTOR-HOST/embed.js" data-teacher="TEACHER-ID" async></script>
 * Adds a round button (bottom right) that opens the teacher's page in a panel: talk or type, as in the app.
 * Optional: data-label="Ask Sharma Sir", data-position="left". No cookies are set on the host site. */
(function () {
  var s = document.currentScript;
  if (!s || window.__brightorEmbed) return;
  window.__brightorEmbed = true;
  var id = (s.getAttribute("data-teacher") || "").replace(/[^a-z0-9-]/g, "");
  if (!id) return;
  var origin = new URL(s.src).origin;
  var left = s.getAttribute("data-position") === "left";
  var label = s.getAttribute("data-label") || "Ask my AI teacher";
  var side = left ? "left:20px;" : "right:20px;";

  var btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute("aria-label", label);
  btn.setAttribute("aria-expanded", "false");
  btn.style.cssText = "position:fixed;bottom:20px;" + side + "z-index:2147483646;display:flex;align-items:center;gap:10px;height:60px;padding:4px 18px 4px 4px;border:0;border-radius:30px;background:#1f4fb8;color:#fff;font:700 15px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25);cursor:pointer";
  var img = document.createElement("img");
  img.src = origin + "/api/teachers/" + id + "/portrait";
  img.alt = "";
  img.style.cssText = "width:52px;height:52px;border-radius:50%;object-fit:cover;object-position:50% 28%;background:#fff";
  btn.appendChild(img);
  btn.appendChild(document.createTextNode(label));

  var panel = document.createElement("div");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", label);
  panel.style.cssText = "position:fixed;bottom:92px;" + side + "z-index:2147483647;width:min(400px,calc(100vw - 24px));height:min(680px,calc(100vh - 120px));border-radius:20px;overflow:hidden;box-shadow:0 12px 48px rgba(0,0,0,.3);background:#fff;display:none";
  var frame;

  function open() {
    if (!frame) {
      frame = document.createElement("iframe");
      frame.src = origin + "/t/" + id + "?embed=1";
      frame.title = label;
      frame.allow = "microphone; autoplay; clipboard-write";
      frame.style.cssText = "width:100%;height:100%;border:0";
      panel.appendChild(frame);
    }
    panel.style.display = "block";
    btn.setAttribute("aria-expanded", "true");
  }
  function close() {
    panel.style.display = "none";
    btn.setAttribute("aria-expanded", "false");
    btn.focus();
  }
  btn.addEventListener("click", function () {
    panel.style.display === "block" ? close() : open();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && panel.style.display === "block") close();
  });
  document.body.appendChild(panel);
  document.body.appendChild(btn);
})();
