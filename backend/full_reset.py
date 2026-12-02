"""
FULL RESET — deletes ALL chunks from ALL categories in both MySQL and
ChromaDB. Use this when you want a completely clean slate before
re-running build_index.py for every Act from scratch.

This does NOT touch users, chat_history, or your raw_data/chunked JSON
files — only the legal_chunks table and the ChromaDB vector collections.

Run from backend/:
    python full_reset.py
You will be asked to type CONFIRM before anything is deleted.
"""
import os
import chromadb
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

ALL_CATEGORIES = ["consumer", "employment", "property", "contract"]
CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "../vector_store/chroma_db")
chroma_client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)


def get_mysql_connection():
    return mysql.connector.connect(
        host=os.getenv("MYSQL_HOST", "localhost"),
        user=os.getenv("MYSQL_USER", "root"),
        password=os.getenv("MYSQL_PASSWORD"),
        database=os.getenv("MYSQL_DATABASE", "legal_assistant")
    )


def main():
    print("This will DELETE ALL rows from legal_chunks (MySQL) and ALL")
    print("ChromaDB collections (legal_consumer, legal_employment,")
    print("legal_property, legal_contract). This cannot be undone.")
    confirm = input("Type CONFIRM to proceed: ")

    if confirm.strip() != "CONFIRM":
        print("Aborted. Nothing was deleted.")
        return

    # Delete every ChromaDB collection outright (cleaner than deleting all IDs one by one)
    for category in ALL_CATEGORIES:
        collection_name = f"legal_{category}"
        try:
            chroma_client.delete_collection(name=collection_name)
            print(f"Deleted ChromaDB collection '{collection_name}'.")
        except Exception as e:
            print(f"Collection '{collection_name}' not found or already empty ({e}).")

    # Wipe MySQL table
    conn = get_mysql_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM legal_chunks")
    conn.commit()
    print(f"Deleted {cur.rowcount} rows from MySQL legal_chunks table.")
    cur.close()
    conn.close()

    print("\nFull reset done. legal_chunks is empty and all ChromaDB")
    print("collections have been removed (they'll be recreated automatically")
    print("the next time build_index.py runs).")


if __name__ == "__main__":
    main()