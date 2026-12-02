"""
Step 4: Text Chunking
Splits cleaned Act text into chunks, trying to keep each chunk aligned to one
Section of the Act (so metadata like "Section 39" stays meaningful).
Falls back to a plain recursive splitter for oversized sections.
"""
import re
from langchain_text_splitters import RecursiveCharacterTextSplitter

MAX_CHUNK_CHARS = 1800  # roughly 400-500 tokens

sub_splitter = RecursiveCharacterTextSplitter(
    chunk_size=MAX_CHUNK_CHARS,
    chunk_overlap=150,
    separators=["\n\n", "\n", ". ", " "]
)

# Matches lines like "39. Findings of District Commission.—(1) ..."
SECTION_PATTERN = re.compile(r'\n(\d{1,3})\.\s+([A-Z][^\n]{0,120}?)\.\—', re.MULTILINE)


def chunk_act_text(text: str, act_name: str) -> list[dict]:
    """
    Returns a list of dicts: {section, chunk_text}
    """
    matches = list(SECTION_PATTERN.finditer(text))
    chunks = []

    if not matches:
        # No section markers found (e.g. a summary block) — plain chunk
        for piece in sub_splitter.split_text(text):
            chunks.append({"section": None, "chunk_text": piece})
        return chunks

    for i, match in enumerate(matches):
        section_num = match.group(1)
        section_title = match.group(2).strip()
        start = match.start()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        section_text = text[start:end].strip()

        section_label = f"Section {section_num} ({section_title})"

        if len(section_text) <= MAX_CHUNK_CHARS:
            chunks.append({"section": section_label, "chunk_text": section_text})
        else:
            # Section too long (e.g. Section 38) — split further, keep section label on each piece
            for piece in sub_splitter.split_text(section_text):
                chunks.append({"section": section_label, "chunk_text": piece})

    return chunks


if __name__ == "__main__":
    import sys
    import json
    from pathlib import Path

    input_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(
        "../raw_data/consumer_law/consumer_protection_act_2019_cleaned.txt"
    )
    text = input_path.read_text(encoding="utf-8")

    result = chunk_act_text(text, act_name="Consumer Protection Act, 2019")

    print(f"Generated {len(result)} chunks")
    for i, c in enumerate(result[:3]):
        print(f"\n--- Chunk {i+1} | {c['section']} ---")
        print(c["chunk_text"][:200], "...")

    out_path = input_path.with_name(input_path.stem + "_chunks.json")
    out_path.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"\nAll chunks saved to: {out_path}")
