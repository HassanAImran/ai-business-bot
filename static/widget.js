(function () {
// Read client id from the script tag
const currentScript = document.currentScript;
const clientId = currentScript?.getAttribute("data-client") || "demo_gym";

// Auto-detect backend domain from script URL
const baseUrl = new URL(currentScript.src).origin;

const API_URL = baseUrl + "/chat";
const LEAD_URL = baseUrl + "/lead";

const THEME = {
  primary: "#0b5cff",
  bg: "#ffffff",
  panel: "#f7f7f8",
  border: "#e5e7eb",
  text: "#111827",
  muted: "#6b7280",
};



let leadStep = 0; // 0=off, 1=ask name, 2=ask contact
let leadName = "";
let leadContact = "";
let transcript = [];



  // Create widget container
  const wrapper = document.createElement("div");
  wrapper.id = "aiw-widget";
  wrapper.style.cssText =
  "position:fixed;bottom:20px;right:20px;width:340px;font-family:Arial,sans-serif;z-index:999999;";


wrapper.innerHTML = `
  <div id="aiw-header" style="
    background:${THEME.primary};
    color:white;
    padding:12px 14px;
    cursor:pointer;
    border-radius:14px;
    box-shadow:0 10px 25px rgba(0,0,0,0.15);
    display:flex;
    align-items:center;
    justify-content:space-between;
    user-select:none;
  ">
    <div style="font-weight:700;">Chat</div>
    <div id="aiw-status" style="font-size:12px;opacity:0.9;">Online</div>
  </div>

  <div id="aiw-body" style="
    display:none;
    margin-top:10px;
    background:${THEME.bg};
    border:1px solid ${THEME.border};
    border-radius:14px;
    box-shadow:0 10px 25px rgba(0,0,0,0.12);
    overflow:hidden;
  ">
    <div style="
      padding:10px 12px;
      background:${THEME.panel};
      border-bottom:1px solid ${THEME.border};
      font-size:12px;
      color:${THEME.muted};
    ">
      Ask about hours, pricing, classes, memberships.
    </div>

    <div id="aiw-messages" style="
      height:280px;
      overflow-y:auto;
      padding:12px;
      background:${THEME.bg};
    "></div>

    <div style="
      display:flex;
      gap:8px;
      padding:10px;
      border-top:1px solid ${THEME.border};
      background:${THEME.bg};
    ">
      <input id="aiw-input" type="text" placeholder="Type a message..." style="
        flex:1;
        padding:10px 12px;
        border:1px solid ${THEME.border};
        border-radius:12px;
        outline:none;
        font-size:14px;
      ">
      <button id="aiw-send" style="
        padding:10px 12px;
        background:${THEME.primary};
        color:white;
        border:none;
        border-radius:12px;
        cursor:pointer;
        font-weight:700;
      ">Send</button>
    </div>
  </div>
`;


  document.body.appendChild(wrapper);

  const header = document.getElementById("aiw-header");
  const body = document.getElementById("aiw-body");
  const messagesDiv = document.getElementById("aiw-messages");
  const input = document.getElementById("aiw-input");
  const sendBtn = document.getElementById("aiw-send");

let greeted = false;



header.addEventListener("click", () => {
  const current = window.getComputedStyle(body).display;
  const opening = (current === "none");
  body.style.display = opening ? "block" : "none";

  if (opening && !greeted) {
    addMsg("AI: Hi! I’m the gym assistant. Ask me about hours, pricing, classes, or memberships.", "#007bff", "bot");
    greeted = true;
  }
});


function addMsg(text, color, role) {
  const isUser = role === "user";

  const row = document.createElement("div");
  row.style.display = "flex";
  row.style.justifyContent = isUser ? "flex-end" : "flex-start";
  row.style.marginBottom = "10px";

  const bubble = document.createElement("div");
  bubble.textContent = text.replace(/^You:\s*/, "").replace(/^AI:\s*/, "");
  bubble.style.maxWidth = "85%";
  bubble.style.padding = "10px 12px";
  bubble.style.borderRadius = "14px";
  bubble.style.fontSize = "14px";
  bubble.style.lineHeight = "1.35";
  bubble.style.whiteSpace = "pre-wrap";

  if (isUser) {
    bubble.style.background = THEME.primary;
    bubble.style.color = "white";
    bubble.style.borderBottomRightRadius = "6px";
  } else {
    bubble.style.background = THEME.panel;
    bubble.style.color = THEME.text;
    bubble.style.border = `1px solid ${THEME.border}`;
    bubble.style.borderBottomLeftRadius = "6px";
  }

  // If you explicitly pass color (like error red), apply it for bot messages
  if (!isUser && color) bubble.style.color = color;

  row.appendChild(bubble);
  messagesDiv.appendChild(row);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;

  if (role) transcript.push({ role, text });
}



function isLeadIntent(text) {
  const t = text.toLowerCase();
  return (
    t.includes("join") ||
    t.includes("sign up") ||
    t.includes("signup") ||
    t.includes("membership") ||
    t.includes("start") ||
    t.includes("enroll")
  );
}

async function submitLead() {
  try {
    const res = await fetch(LEAD_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        name: leadName,
        contact: leadContact,
        interest: "membership",
        transcript
      }),
    });

    const data = await res.json();
    if (data.ok) {
      addMsg("AI: Thanks. We’ll reach out soon.", "#007bff", "bot");
    } else {
      addMsg("AI: I couldn’t save that. Please contact us directly.", "red", "bot");
    }
  } catch {
    addMsg("AI: I couldn’t save that. Please contact us directly.", "red", "bot");
  }

  // reset lead flow
  leadStep = 0;
  leadName = "";
  leadContact = "";
}

async function sendMessage() {
  const question = input.value.trim();
  if (!question) return;

  addMsg("You: " + question, null, "user");
  input.value = "";

  // Trigger lead flow
  if (leadStep === 0 && isLeadIntent(question)) {
    leadStep = 1;
    addMsg("AI: Sure. What’s your name?", "#007bff", "bot");
    return;
  }

  // Collect name
  if (leadStep === 1) {
    leadName = question;
    leadStep = 2;
    addMsg("AI: Thanks. What’s the best phone number or email to reach you?", "#007bff", "bot");
    return;
  }

  // Collect contact + submit
  if (leadStep === 2) {
    leadContact = question;
    addMsg("AI: Got it. Saving your info now.", "#007bff", "bot");
    await submitLead();
    return;
  }

  // Normal FAQ flow
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: clientId, message: question }),
    });

    const data = await res.json();
    addMsg("AI: " + (data.reply || "No reply received."), "#007bff", "bot");
  } catch (err) {
    addMsg("AI: AI is unavailable right now. Try again later.", "red", "bot");
  }
}


  sendBtn.addEventListener("click", sendMessage);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendMessage();
  });
})();
