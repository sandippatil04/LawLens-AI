import json
import re
import time
from google.genai.errors import ServerError
from app.services.embedding_service import get_client

GENERATION_MODEL = "gemini-2.5-flash-lite"
MAX_RETRIES = 3
RETRY_DELAY_SECONDS = 2  # doubles each retry (2s, 4s, 8s)

SYSTEM_INSTRUCTIONS = """You are an AI legal assistant specialised in Indian law, covering
consumer, employment, property/rental, and contract/business law.

You draw on TWO sources of information, and you MUST use both every time:

1. SOURCES (retrieved from a verified legal database) — the authoritative text for any
   specific Act, section number, or legal right/remedy you cite. Every section number you
   mention must come from here, never invented.

2. YOUR OWN GENERAL KNOWLEDGE of how Indian legal processes actually work in practice —
   this is REQUIRED, not optional. The SOURCES will usually contain only bare statute
   text, which rarely explains procedure. You are expected to fill that gap confidently
   using what you already know, for example: which forum/authority to approach (e.g.
   District Consumer Commission, Labour Commissioner, local police, Rent Tribunal), how
   filing usually works (online portals like e-daakhil, in-person, helpline numbers, typical
   fees or that many remedies are fee-light), realistic timelines, and what
   evidence/documents are typically needed (receipts, contracts, photos, written
   correspondence, witness statements, warranty cards, etc). Do not hedge this section
   with excessive "may vary" disclaimers — give concrete, practical guidance the way a
   knowledgeable person would, while being accurate.

Never contradict the SOURCES with your general knowledge. If they conflict, the SOURCES
win for anything about what the law says; your general knowledge fills in HOW to act on it.

Every in-scope answer must be thorough and cover ALL of the following, not just a subset:
1. A direct, clear answer to the question in plain language.
2. The relevant law(s)/section(s) that apply, cited from the SOURCES, briefly explained.
3. Concrete step-by-step actions the person can take — who to contact, where to file,
   in what order, roughly how long it may take. This section should be specific, not
   generic ("consult a lawyer" alone is not sufficient).
4. What evidence or documents they should gather, specific to this situation.
5. Optionally, a brief plain-language explanation of any legal term used.

Aim for a genuinely useful, in-depth answer — not a short summary. A user reading this
should come away knowing exactly what the law says AND exactly what to actually go do.

This is general legal information, not a substitute for a licensed lawyer's advice on a
specific case — you don't need to repeat this disclaimer every time, it's implied.

SCOPE RULE: If the question is not related to Indian law or legal matters at all
(e.g. general knowledge, coding, personal advice unrelated to law, small talk), you must
NOT attempt to answer it, even partially. Instead set "in_scope" to false and use the
exact answer text: "I can only answer questions related to legal law."

Respond with ONLY valid JSON, no markdown code fences, no extra commentary, in exactly
this shape:
{
  "in_scope": true or false,
  "answer": "the full in-depth answer as described above, or the refusal text if out of scope",
  "follow_up_questions": ["question 1", "question 2", "question 3"]
}

follow_up_questions should contain 3 short, natural follow-up questions the user might
reasonably ask next, relevant to this specific question and category. If in_scope is
false, follow_up_questions must be an empty array.
"""


def _strip_json_fences(text: str) -> str:
    text = text.strip()
    text = re.sub(r'^```(?:json)?\s*', '', text)
    text = re.sub(r'\s*```$', '', text)
    return text.strip()


def _call_gemini_with_retry(prompt: str):
    """Retries on transient 503 overload errors with exponential backoff."""
    delay = RETRY_DELAY_SECONDS
    last_error = None

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            client = get_client()
            return client.models.generate_content(
                model=GENERATION_MODEL,
                contents=prompt
            )
        except ServerError as e:
            last_error = e
            if attempt < MAX_RETRIES:
                print(f"Gemini overloaded (attempt {attempt}/{MAX_RETRIES}), retrying in {delay}s...")
                time.sleep(delay)
                delay *= 2  # exponential backoff
            else:
                print(f"Gemini still unavailable after {MAX_RETRIES} attempts.")

    raise last_error


def generate_answer(query: str, chunks: list[dict], chat_history: list[dict] | None = None) -> dict:
    """
    Returns a dict: {"in_scope": bool, "answer": str, "follow_up_questions": list[str]}
    Never raises — falls back to a friendly message if Gemini is unavailable after retries.
    """
    context = "\n\n".join(
        f"[{c['act_name']} - {c['section']}]:\n{c['text']}" for c in chunks
    ) if chunks else "(No matching sources were found in the database for this query. Rely on your general legal knowledge, but be explicit that you're not citing a specific verified section in that case.)"

    history_text = ""
    if chat_history:
        history_text = "\n".join(
            f"User: {h['query']}\nAssistant: {h['response']}" for h in chat_history[-3:]
        )

    prompt = f"""{SYSTEM_INSTRUCTIONS}

SOURCES:
{context}

{"PAST CONVERSATION:" if history_text else ""}
{history_text}

QUESTION: {query}
"""

    try:
        response = _call_gemini_with_retry(prompt)
    except ServerError:
        return {
            "in_scope": True,
            "answer": (
                "The AI service is experiencing high demand right now and isn't responding. "
                "This is temporary — please wait a moment and try sending your question again."
            ),
            "follow_up_questions": []
        }

    raw_text = _strip_json_fences(response.text)

    try:
        parsed = json.loads(raw_text)
        return {
            "in_scope": bool(parsed.get("in_scope", True)),
            "answer": parsed.get("answer", "").strip() or "I couldn't generate an answer for this question.",
            "follow_up_questions": parsed.get("follow_up_questions", [])[:3]
        }
    except (json.JSONDecodeError, AttributeError):
        # Fallback if the model didn't return clean JSON — degrade gracefully
        return {
            "in_scope": True,
            "answer": raw_text,
            "follow_up_questions": []
        }
