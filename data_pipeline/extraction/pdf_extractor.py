"""
Step 2: Document Extraction
Extracts raw text from a digital (non-scanned) PDF using PyMuPDF.
If a page yields little/no text (common with scanned pages), falls back to
EasyOCR on that page automatically.
"""
import sys
from pathlib import Path

import fitz  # PyMuPDF


def extract_with_pymupdf(pdf_path: str) -> str:
    doc = fitz.open(pdf_path)
    full_text = []

    for page_num, page in enumerate(doc):
        text = page.get_text()

        if len(text.strip()) < 30:
            # Likely a scanned page with little/no extractable text — OCR fallback
            print(f"Page {page_num + 1}: little text found, falling back to OCR...")
            text = extract_with_ocr(page)

        full_text.append(text)

    doc.close()
    return "\n\n".join(full_text)


def extract_with_ocr(page) -> str:
    import easyocr
    import numpy as np

    # Render the page to an image
    pix = page.get_pixmap(dpi=200)
    img_bytes = pix.tobytes("png")

    reader = easyocr.Reader(["en"], gpu=False)
    result = reader.readtext(img_bytes, detail=0, paragraph=True)
    return "\n".join(result)


if __name__ == "__main__":
    input_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(
        "../raw_data/consumer_law/consumer_protection_act_2019.pdf"
    )

    print(f"Extracting text from: {input_path}")
    text = extract_with_pymupdf(str(input_path))

    output_path = input_path.with_suffix(".txt")
    output_path.write_text(text, encoding="utf-8")

    print(f"Extracted {len(text)} characters")
    print(f"Saved to: {output_path}")
