"""
Step 5 + 6: Vector Storage (ChromaDB) + Metadata Storage (MySQL)

Reads the chunks JSON produced by chunker.py, embeds each chunk with Gemini,
stores the vector + text in ChromaDB, and stores structured metadata in MySQL.
Both are linked by the same chunk_id (a UUID).

USAGE (all 4 arguments are now required, no more hardcoded defaults):
    python build_index.py <chunks_file> <category> <act_name> <source_url>

Example:
    python build_index.py ../raw_data/employment_law/code_on_wages_2019_cleaned_chunks.json \\
        employment "Code on Wages, 2019" \\
        https://www.indiacode.nic.in/bitstream/123456789/xxxxx/1/wages_act.pdf
"""
import sys
import json
import uuid
import time
from pathlib import Path

import chromadb
import mysql.connector
from google import genai
from dotenv import load_dotenv
import os

load_dotenv(dotenv_path=Path(__file__).resolve().parents[2] / "backend" / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "legal_assistant")
CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "../../vector_store/chroma_db")

VALID_CATEGORIES = {"consumer", "employment", "property", "contract"}

client = genai.Client(api_key=GEMINI_API_KEY)
chroma_client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)


def embed_text(text: str) -> list[float]:
    result = client.models.embed_content(
        model="gemini-embedding-001",
        contents=text
    )
    return result.embeddings[0].values


def get_mysql_connection():
    return mysql.connector.connect(
        host=MYSQL_HOST,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        database=MYSQL_DATABASE
    )


def build_index(chunks_path: str, category: str, act_name: str, source_url: str):
    if category not in VALID_CATEGORIES:
        print(f"ERROR: category must be one of {VALID_CATEGORIES}, got '{category}'")
        sys.exit(1)

    chunks = json.loads(Path(chunks_path).read_text(encoding="utf-8"))
    collection = chroma_client.get_or_create_collection(name=f"legal_{category}")

    conn = get_mysql_connection()
    cur = conn.cursor()

    print(f"Embedding {len(chunks)} chunks for '{act_name}' into category '{category}'...")

    inserted = 0
    for chunk in chunks:
        chunk_id = str(uuid.uuid4())
        chunk_text = chunk["chunk_text"]
        section = chunk.get("section") or "N/A"

        try:
            vector = embed_text(chunk_text)
        except Exception as e:
            print(f"Embedding failed for a chunk, skipping: {e}")
            time.sleep(2)
            continue

        collection.add(
            ids=[chunk_id],
            embeddings=[vector],
            documents=[chunk_text],
            metadatas=[{"act_name": act_name, "section": section, "category": category}]
        )

        try:
            cur.execute(
                """
                INSERT INTO legal_chunks
                (chunk_id, category, act_name, section, source_type, source_url, chunk_text)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (chunk_id, category, act_name, section, "act", source_url, chunk_text)
            )
        except mysql.connector.Error as e:
            print(f"MySQL insert failed for a chunk: {e}")
            continue

        inserted += 1
        if inserted % 5 == 0:
            print(f"Inserted {inserted}/{len(chunks)} chunks...")
            conn.commit()
            time.sleep(1)

    conn.commit()
    cur.close()
    conn.close()

    print(f"\nDone. Inserted {inserted} chunks into ChromaDB collection 'legal_{category}' "
          f"and MySQL under act_name='{act_name}'.")


if __name__ == "__main__":
    if len(sys.argv) != 5:
        print("Usage: python build_index.py <chunks_file> <category> <act_name> <source_url>")
        print(f"       category must be one of: {', '.join(VALID_CATEGORIES)}")
        sys.exit(1)

    build_index(
        chunks_path=sys.argv[1],
        category=sys.argv[2],
        act_name=sys.argv[3],
        source_url=sys.argv[4]
    )