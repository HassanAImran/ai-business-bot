from ai_core.utils import load_kb, retrieve_relevant_rows

kb = load_kb()
print("Loaded rows:", len(kb))

results = retrieve_relevant_rows("What are your hours?", kb)
print("Results:", results)
