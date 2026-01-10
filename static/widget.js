(function () {
// Read client id from the script tag
const currentScript = document.currentScript;
const clientId = currentScript?.getAttribute("data-client") || "demo_gym";

// Auto-detect backend domain from script URL
const baseUrl = new URL(currentScript.src).origin;

const API_URL = baseUrl + "/chat";
const LEAD_URL = baseUrl + "/lead";


let leadStep = 0; // 0=off, 1=ask name, 2=ask contact
let leadName = "";
let leadContact = "";
let transcript = [];



  // Create widget container
  const wrapper = document.createElement("div");
  wrapper.id = "aiw-widget";
  wrapper.style.cssText =
    "position:fixed;bottom:20px;right:20px;width:300px;font-family:Arial,sans-serif;z-index:999999;";

  wrapper.innerHTML = `
    <div id="aiw-header" style="background:#007bff;color:white;padding:10px;cursor:pointer;border-radius:10px 10px 0 0;">
      Chat with our AI Assistant
    </div>
    <div id="aiw-body" style="display:none;background:#f1f1f1;border:1px solid #ccc;border-radius:0 0 10px 10px;max-height:400px;overflow-y:auto;padding:10px;">
      <div id="aiw-messages" style="height:250px;overflow-y:auto;margin-bottom:10px;"></div>
      <input id="aiw-input" type="text" placeholder="Type your question..." style="width:80%;padding:5px;">
      <button id="aiw-send" style="width:18%;padding:5px;background:#007bff;color:white;border:none;cursor:pointer;">Send</button>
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
  const div = document.createElement("div");
  div.textContent = text;
  div.style.marginBottom = "8px";
  if (color) div.style.color = color;
  messagesDiv.appendChild(div);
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
