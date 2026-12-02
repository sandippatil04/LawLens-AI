"""
Step 3: Data Cleaning
Removes noise, extra whitespace, and page-break artifacts from raw extracted text.
"""
import re


def clean_text(raw_text: str) -> str:
    text = raw_text

    # Collapse multiple blank lines into one
    text = re.sub(r'\n{3,}', '\n\n', text)

    # Remove stray page numbers on their own line (e.g. "17")
    text = re.sub(r'\n\d{1,3}\n', '\n', text)

    # Collapse multiple spaces
    text = re.sub(r'[ \t]{2,}', ' ', text)

    # Strip leading/trailing whitespace per line
    text = '\n'.join(line.strip() for line in text.split('\n'))

    # Remove empty lines left after stripping
    text = re.sub(r'\n{2,}', '\n\n', text)

    return text.strip()


if __name__ == "__main__":
    import sys
    from pathlib import Path

    input_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(
        "../raw_data/consumer_law/consumer_protection_act_2019.txt"
    )
    raw = input_path.read_text(encoding="utf-8")
    cleaned = clean_text(raw)

    output_path = input_path.with_name(input_path.stem + "_cleaned.txt")
    output_path.write_text(cleaned, encoding="utf-8")
    print(f"Cleaned text written to: {output_path}")
    print(f"Original length: {len(raw)} chars | Cleaned length: {len(cleaned)} chars")
