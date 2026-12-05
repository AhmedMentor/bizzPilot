(function () {
  var script = document.currentScript;
  var agentId = script.getAttribute("data-agent-id");
  var title = script.getAttribute("data-title") || "Chat with us";
  var api = script.src.replace(/\/static\/widget\.js.*$/, "");
  if (!agentId) { return; }

  var style = document.createElement("style");
  style.textContent =
    "#bp-btn{position:fixed;right:20px;bottom:20px;width:56px;height:56px;border-radius:50%;border:0;background:#2f5d50;color:#fff;font-size:15px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);z-index:99999}" +
    "#bp-panel{position:fixed;right:20px;bottom:88px;width:340px;max-width:calc(100vw - 40px);height:460px;max-height:calc(100vh - 110px);display:none;flex-direction:column;background:#fbfaf7;border:1px solid #e4dfd5;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.2);overflow:hidden;font-family:system-ui,sans-serif;z-index:99999}" +
    "#bp-head{padding:14px 16px;background:#2f5d50;color:#fff;font-weight:600}" +
    "#bp-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}" +
    ".bp-m{max-width:85%;padding:9px 12px;border-radius:12px;font-size:14px;line-height:1.4;white-space:pre-wrap}" +
    ".bp-u{align-self:flex-end;background:#ece7dc;color:#1f1d1a}" +
    ".bp-b{align-self:flex-start;background:#fff;border:1px solid #e4dfd5;color:#1f1d1a}" +
    "#bp-form{display:flex;gap:8px;padding:10px;border-top:1px solid #e4dfd5}" +
    "#bp-input{flex:1;padding:9px 10px;border:1px solid #e4dfd5;border-radius:8px;font-size:14px}" +
    "#bp-send{padding:0 14px;border:0;border-radius:8px;background:#2f5d50;color:#fff;cursor:pointer}";
  document.head.appendChild(style);

  var btn = document.createElement("button");
  btn.id = "bp-btn"; btn.textContent = "Chat";
  var panel = document.createElement("div"); panel.id = "bp-panel";
  var head = document.createElement("div"); head.id = "bp-head"; head.textContent = title;
  var msgs = document.createElement("div"); msgs.id = "bp-msgs";
  var form = document.createElement("form"); form.id = "bp-form";
  var input = document.createElement("input");
  input.id = "bp-input"; input.placeholder = "Type your question"; input.maxLength = 1000;
  var send = document.createElement("button");
  send.id = "bp-send"; send.type = "submit"; send.textContent = "Send";
  form.appendChild(input); form.appendChild(send);
  panel.appendChild(head); panel.appendChild(msgs); panel.appendChild(form);
  document.body.appendChild(btn); document.body.appendChild(panel);

  function add(text, who) {
    var d = document.createElement("div");
    d.className = "bp-m " + (who === "user" ? "bp-u" : "bp-b");
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  btn.onclick = function () {
    var open = panel.style.display === "flex";
    panel.style.display = open ? "none" : "flex";
    if (!open && !msgs.children.length) { add("Hi! How can I help you today?", "bot"); }
  };

  form.onsubmit = async function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) { return; }
    input.value = "";
    add(text, "user");
    var pending = add("...", "bot");
    try {
      var res = await fetch(api + "/widget/" + agentId + "/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text })
      });
      var data = await res.json();
      if (!res.ok) {
        throw new Error(typeof data.detail === "string" ? data.detail : "Something went wrong.");
      }
      for (var i = 0; i < 60; i++) {
        await wait(1500);
        var r = await fetch(api + "/widget/" + agentId + "/runs/" + data.run_id);
        var s = await r.json();
        if (s.status === "done") { pending.textContent = s.output || "No answer."; return; }
        if (s.status === "failed") { throw new Error("Sorry, I could not answer that right now."); }
      }
      throw new Error("This is taking longer than expected. Please try again.");
    } catch (err) {
      pending.textContent = err.message || "Something went wrong.";
    }
  };
})();