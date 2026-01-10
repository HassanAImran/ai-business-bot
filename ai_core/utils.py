from ai_core.clients import CLIENT_SHEETS
import csv
import requests
from io import StringIO



def load_kb(client_id="demo_gym"):
    if client_id not in CLIENT_SHEETS:
        raise ValueError("Unknown client_id")

    sheet_url = CLIENT_SHEETS[client_id]["kb_csv"]


    response = requests.get(sheet_url)
    response.raise_for_status()
    response.encoding = "utf-8"

    csv_text = response.text
    reader = csv.DictReader(StringIO(csv_text))

    rows = []
    for row in reader:
        rows.append({
            "category": row.get("category", "").lower(),
            "question": row.get("question", ""),
            "answer": row.get("answer", ""),
            "keywords": row.get("keywords", "").lower()
        })

    return rows



def retrieve_relevant_rows(user_question, kb_rows):
    """
    Very simple keyword matcher.
    Finds rows where keywords appear in the question.
    """
    question = user_question.lower()
    matches = []

    for row in kb_rows:
        keyword_hits = 0
        for keyword in row["keywords"].split():
            if keyword in question:
                keyword_hits += 1

        if keyword_hits > 0:
            matches.append((keyword_hits, row))

    matches.sort(reverse=True, key=lambda x: x[0])

    # Return top 3 matches
    return [row for _, row in matches[:3]]
