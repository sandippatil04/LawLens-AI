import io
import json
import re

import fitz
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Pt

from app.services.generation import _call_gemini_with_retry


GENERATION_PROMPT = """You are an Indian legal-document drafting assistant.

Create a professional DRAFT of the requested document using the details supplied by the user.

Do not invent names, dates, amounts, addresses, or facts. If information is missing, use a clearly
marked placeholder such as [INSERT ...]. Use neutral legal language and include only clauses relevant
to the requested document. This is a draft for review, not a substitute for a lawyer's advice.

DOCUMENT TYPE:

{document_type}

DETAILS:

{details}

ADDITIONAL INSTRUCTIONS:

{instructions}

Return only the document body, without commentary about the process.
"""


COMPARE_PROMPT = """You are an AI legal assistant comparing two Indian legal documents.

Compare the documents factually. Do not declare either contract universally "better"; instead explain
material differences and what a signer should review. Return ONLY valid JSON:

{{
  "summary": "2-5 sentence summary",
  "clauses": [
    {{
      "title": "clause/topic",
      "contractA": "what A says",
      "contractB": "what B says",
      "note": "material difference or review point"
    }}
  ]
}}

Use only information present in the documents. If a topic is absent, say it is not found.

DOCUMENT A:

{document_a}

DOCUMENT B:

{document_b}
"""


def extract_pdf_text(pdf_bytes: bytes) -> str:
    """
    Extract readable text from a PDF file.
    Used by the contract comparison feature.
    """
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")

    try:
        return "\n\n".join(page.get_text() for page in doc)
    finally:
        doc.close()


def generate_document_text(
    document_type: str,
    details: str,
    instructions: str = ""
) -> str:
    """
    Generate the legal document content using Gemini.
    """

    prompt = GENERATION_PROMPT.format(
        document_type=document_type,
        details=details,
        instructions=instructions or "(none)"
    )

    return _call_gemini_with_retry(prompt).text.strip()


def generate_document_docx(
    document_type: str,
    details: str,
    instructions: str = ""
) -> bytes:
    """
    Generate an editable Microsoft Word (.docx) document.

    Converts common Markdown formatting from Gemini into
    proper Word formatting.
    """

    # Generate document text using the existing Gemini logic
    text = generate_document_text(
        document_type,
        details,
        instructions
    )

    # Create Word document
    document = Document()

    # ---------------------------------------------------------
    # Document title
    # ---------------------------------------------------------

    title = document.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    title_run = title.add_run(document_type.strip())
    title_run.bold = True
    title_run.font.size = Pt(16)

    title.paragraph_format.space_after = Pt(16)

    # ---------------------------------------------------------
    # Helper: add text with Markdown-style bold formatting
    # ---------------------------------------------------------

    def add_formatted_text(paragraph, content):
        """
        Convert **bold text** into actual Word bold formatting.
        """

        # Split text around **bold** sections
        parts = re.split(r"(\*\*.*?\*\*)", content)

        for part in parts:

            if not part:
                continue

            # Markdown bold
            if part.startswith("**") and part.endswith("**"):
                run = paragraph.add_run(part[2:-2])
                run.bold = True
                run.font.size = Pt(11)

            else:
                run = paragraph.add_run(part)
                run.font.size = Pt(11)

    # ---------------------------------------------------------
    # Document body
    # ---------------------------------------------------------

    text = text.replace("\r\n", "\n").replace("\r", "\n")

    paragraphs = re.split(r"\n\s*\n", text)

    for paragraph_text in paragraphs:

        paragraph_text = paragraph_text.strip()

        if not paragraph_text:
            continue

        paragraph = document.add_paragraph()

        paragraph.paragraph_format.space_after = Pt(8)
        paragraph.paragraph_format.line_spacing = 1.15

        add_formatted_text(
            paragraph,
            paragraph_text
        )

    # ---------------------------------------------------------
    # Disclaimer
    # ---------------------------------------------------------

    document.add_paragraph()

    disclaimer = document.add_paragraph()

    disclaimer_run = disclaimer.add_run(
        "AI-generated draft. Review the document and obtain "
        "professional legal advice where appropriate before "
        "signing or using it."
    )

    disclaimer_run.italic = True
    disclaimer_run.font.size = Pt(8.5)

    # ---------------------------------------------------------
    # Save DOCX
    # ---------------------------------------------------------

    buffer = io.BytesIO()

    document.save(buffer)

    buffer.seek(0)

    return buffer.getvalue()


def compare_documents(document_a: str, document_b: str) -> dict:
    """
    Compare two legal documents using Gemini.
    This function is unchanged in functionality.
    """

    # Keep prompts bounded while preserving the beginning
    # and end of each document.
    def compact(text):
        if len(text) <= 30000:
            return text

        return (
            text[:22000]
            + "\n\n[...middle omitted for model context...]\n\n"
            + text[-8000:]
        )

    prompt = COMPARE_PROMPT.format(
        document_a=compact(document_a),
        document_b=compact(document_b)
    )

    raw = _call_gemini_with_retry(prompt).text.strip()

    # Remove Markdown JSON code fences if Gemini adds them.
    raw = re.sub(r"^```(?:json)?\s*", "", raw, flags=re.IGNORECASE)
    raw = re.sub(r"\s*```$", "", raw)

    try:
        data = json.loads(raw)

        return {
            "summary": data.get("summary", ""),
            "clauses": data.get("clauses", [])
        }

    except Exception:
        return {
            "summary": raw,
            "clauses": []
        }