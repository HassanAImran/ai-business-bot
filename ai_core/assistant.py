from ai_core.utils import load_kb, retrieve_relevant_rows

# Cache KB per client_id
_kb_cache = {}

def answer_question(client_id: str, user_question: str) -> str:
    global _kb_cache

    if not client_id:
        client_id = "demo_gym"

    # Load + cache the KB for this client
    if client_id not in _kb_cache:
        print(f"Loading knowledge base for: {client_id}")
        _kb_cache[client_id] = load_kb(client_id)

    kb = _kb_cache[client_id]
    matches = retrieve_relevant_rows(user_question, kb)

    if not matches:
        return (
            "I'm not sure based on our current information. "
            "Please contact us and we'll be happy to help."
        )

    return matches[0]["answer"]
