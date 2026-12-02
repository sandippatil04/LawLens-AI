import json
import re
import fitz  # PyMuPDF
from app.services.embedding_service import get_client
from app.services.generation import _call_gemini_with_retry  # reuse retry logic

MODEL = "gemini-2.5-flash-lite"
CHUNK_CHAR_LIMIT = 12000  # roughly what fits comfortably in one call with room for the response

ANALYSIS_PROMPT_TEMPLATE = """You are an AI legal assistant analysing a contract/legal document
for a non-lawyer in India. Read the document text below and produce a structured analysis.

Respond with ONLY valid JSON, no markdown fences, no extra commentary, in exactly this shape:
{{
  "document_type": "a short label for what kind of document this is, e.g. 'Residential Rental Agreement'",
  "summary": "a clear plain-language summary of what this document says and what it means for the person signing it, 3-6 sentences",
  "key_clauses": [
    {{"title": "short clause name, e.g. 'Security Deposit'", "explanation": "what it says and what it means in plain language", "risk_level": "low, medium, or high"}}
  ],
  "red_flags": ["specific concerning terms, unusual penalties, one-sided clauses, or missing protections — be specific, reference the actual clause"],
  "recommended_questions": ["3-5 questions the person should ask the other party or a lawyer before signing"]
}}

Extract 4-8 key_clauses covering things like: payment/rent amount, security deposit, duration/term,
termination conditions, penalties for breach, renewal terms, maintenance/repair responsibility,
and any other legally significant clause present. Mark risk_level "high" for clauses that are
unusually one-sided, have harsh penalties, or waive important rights of the signing party.

If red_flags is empty, return an empty array — do not invent concerns that aren't there.

DOCUMENT TEXT:
{document_text}
"""

CHUNK_SUMMARY_PROMPT = """Summarise the following portion of a legal document in plain language,
in 4-6 sentences, focusing on any clauses about payment, penalties, termination, obligations, or
rights. This is one part of a longer document — just summarise this part factually.

TEXT:
{chunk_text}
"""


def _strip_json_fences(text: str) -> str:
    text = text.strip()
    text = re.sub(r'^```(?:json)?\s*', '', text)
    text = re.sub(r'\s*```$', '', text)
    return text.strip()


def extract_text_from_pdf_bytes(pdf_bytes: bytes) -> str:
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    full_text = []
    for page in doc:
        full_text.append(page.get_text())
    doc.close()
    return "\n\n".join(full_text)


def _summarize_chunk(chunk_text: str) -> str:
    prompt = CHUNK_SUMMARY_PROMPT.format(chunk_text=chunk_text)
    response = _call_gemini_with_retry(prompt)
    return response.text.strip()


def _chunk_text(text: str, limit: int) -> list[str]:
    chunks = []
    start = 0
    while start < len(text):
        chunks.append(text[start:start + limit])
        start += limit
    return chunks


def analyze_contract(document_text: str) -> dict:
    """
    Returns a dict matching ContractAnalysisResponse.
    For long documents, summarizes in chunks first, then runs the full
    structured analysis on the combined chunk summaries instead of raw text.
    """
    if not document_text.strip():
        return {
            "document_type": "Unknown",
            "summary": "No readable text could be extracted from this document. It may be a scanned image — try a higher quality scan or a text-based PDF.",
            "key_clauses": [],
            "red_flags": [],
            "recommended_questions": []
        }

    text_for_analysis = document_text

    if len(document_text) > CHUNK_CHAR_LIMIT:
        chunks = _chunk_text(document_text, CHUNK_CHAR_LIMIT)
        chunk_summaries = [_summarize_chunk(c) for c in chunks]
        text_for_analysis = "\n\n---\n\n".join(chunk_summaries)

    prompt = ANALYSIS_PROMPT_TEMPLATE.format(document_text=text_for_analysis)
    response = _call_gemini_with_retry(prompt)
    raw_text = _strip_json_fences(response.text)

    try:
        parsed = json.loads(raw_text)
        return {
            "document_type": parsed.get("document_type", "Legal Document"),
            "summary": parsed.get("summary", ""),
            "key_clauses": parsed.get("key_clauses", []),
            "red_flags": parsed.get("red_flags", []),
            "recommended_questions": parsed.get("recommended_questions", [])
        }
    except (json.JSONDecodeError, AttributeError):
        return {
            "document_type": "Legal Document",
            "summary": raw_text,
            "key_clauses": [],
            "red_flags": [],
            "recommended_questions": []
        }
