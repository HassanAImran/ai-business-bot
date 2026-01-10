const input = document.getElementById("userInput");
const button = document.getElementById("askButton");
const responseDiv = document.getElementById("response");

button.addEventListener("click", sendMessage);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendMessage();
});

async function sendMessage() {
  const message = input.value.trim();
  if (!message) return;

  responseDiv.innerHTML = "Thinking...";
  input.value = "";

  try {
    const res = await fetch("http://127.0.0.1:5000/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message })
    });

    const data = await res.json();
    responseDiv.innerHTML = data.reply || "No reply received.";
  } catch (err) {
    responseDiv.innerHTML = "Server error. Is the backend running?";
  }
}
