from flask import Flask, request, jsonify
from datetime import datetime
from flask_cors import CORS
from ai_core.assistant import answer_question
from ai_core.clients import CLIENT_SHEETS
from flask import send_from_directory
import requests


app = Flask(__name__)
CORS(app)  # allow frontend/widget to call your API

@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}
    client_id = (data.get("client_id") or "demo_gym").strip()
    message = (data.get("message") or "").strip()

    if not message:
        return jsonify({"reply": "Please type a question."}), 400

    reply = answer_question(client_id, message)
    return jsonify({"reply": reply})

@app.route("/lead", methods=["POST"])
def lead():
    data = request.get_json(silent=True) or {}

    client_id = (data.get("client_id") or "demo_gym").strip()
    name = (data.get("name") or "").strip()
    contact = (data.get("contact") or "").strip()
    interest = (data.get("interest") or "membership").strip()

    if not name or not contact:
        return jsonify({"ok": False, "error": "Missing name or contact"}), 400

    client_config = CLIENT_SHEETS.get(client_id)
    if not client_config:
        return jsonify({"ok": False, "error": "Unknown client"}), 400

    webhook_url = client_config.get("lead_webhook")
    if not webhook_url:
        return jsonify({"ok": False, "error": "No lead webhook configured"}), 500

    payload = {
        "timestamp": datetime.now().isoformat(timespec="seconds"),
        "name": name,
        "contact": contact,
        "interest": interest,
        "message": "Lead captured from chatbot"
    }

    try:
        r = requests.post(webhook_url, json=payload, timeout=10)
        r.raise_for_status()
    except Exception:
        return jsonify({"ok": False, "error": "Failed to send lead to Google Sheet"}), 500

    return jsonify({"ok": True})

@app.route("/widget.js")
def widget_js():
    return send_from_directory("static", "widget.js")


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})

@app.route("/", methods=["GET"])
def home():
    return "Server is running. Use POST /chat and GET /health."


if __name__ == "__main__":
    # host=0.0.0.0 lets it be reachable on your LAN if needed
    app.run(host="0.0.0.0", port=5000, debug=True)
