"""
Step 7: RAG-based Response Generation (end-to-end test)

Embeds a user question, searches ChromaDB for the closest chunks, pulls
their metadata from MySQL using the shared chunk_id, and asks Gemini to
answer using ONLY those retrieved chunks.

Run from data_pipeline/embedding/:
    python test_query.py "What can I do if a seller refuses to refund a defective product?"
"""
import sys
import os
from pathlib import Path

import chromadb
import mysql.connector
from google import genai
from dotenv import load_dotenv

load_dotenv(dotenv_path=Path(__file__).resolve().parents[2] / "backend" / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "../../vector_store/chroma_db")

client = genai.Client(api_key=GEMINI_API_KEY)
chroma_client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)


def embed_text(text: str) -> list[float]:
    result = client.models.embed_content(model="gemini-embedding-001", contents=text)
    return result.embeddings[0].values


def retrieve(query: str, category: str = "consumer", k: int = 5):
    collection = chroma_client.get_or_create_collection(name=f"legal_{category}")
    query_vector = embed_text(query)

    results = collection.query(
        query_embeddings=[query_vector],
        n_results=k
    )

    chunks = []
    for i in range(len(results["ids"][0])):
        chunks.append({
            "chunk_id": results["ids"][0][i],
            "text": results["documents"][0][i],
            "section": results["metadatas"][0][i]["section"],
            "act_name": results["metadatas"][0][i]["act_name"],
        })
    return chunks


def generate_answer(query: str, chunks: list[dict]) -> str:
    context = "\n\n".join(
        f"""
SOURCE {i + 1}
Act/Law: {c['act_name']}
Section/Rule: {c['section']}
Chunk ID: {c['chunk_id']}
Content:
{c['text']}
"""
        for i, c in enumerate(chunks)
    )

    system_instruction = """
You are an expert AI Legal Assistant specializing in Indian law.

Your purpose is to help ordinary people understand their legal problems
in simple, clear, detailed and practical language.

The user may have no legal education. Explain legal terms in simple
language and do not assume that the user understands Acts, sections,
courts, procedures or legal terminology.

SUPPORTED LEGAL AREAS

This system currently supports:

1. Consumer Law
2. Employment & Labour Law
3. Property & Rental Law
4. Contract & Business Law

For this test, the retrieved documents may mainly belong to one category,
but you should still analyze the user's question broadly and identify
all relevant legal issues within the four supported areas.

IMPORTANT SOURCE RULE

The retrieved SOURCES are verified legal material available to you.

However, the SOURCES are NOT necessarily the complete list of laws
that may apply to the user's situation.

Do NOT assume that only the laws appearing in the SOURCES are relevant.

Analyze the user's facts independently and identify other potentially
relevant laws, rules, regulations, procedures, authorities and remedies.

However:

- Never invent a law.
- Never guess a section number.
- Never invent a case or judgment.
- Never invent a deadline.
- Never present an uncertain legal citation as verified.

If an exact section or legal provision is supported by the SOURCES,
you may cite it.

If you identify another potentially relevant law that is not present
in the SOURCES but are not sufficiently certain about the exact
provision, clearly label it as:

"Additional law that should be verified"

Do not manufacture an exact citation.

LEGAL ANALYSIS

Before answering, identify all reasonably relevant legal issues.

Consider:

- Main legal issue
- Related legal issues
- User's possible rights
- Other party's obligations
- Possible violations
- Possible remedies
- Practical next steps
- Evidence
- Appropriate authorities/forums
- Important deadlines when verified
- Exceptions
- Risks
- Missing facts

Do not include irrelevant laws simply to make the answer longer.

ANSWER STYLE

Write for a normal person, not a lawyer.

Use:
- Simple English
- Short paragraphs
- Clear headings
- Numbered steps
- Bullet points
- Simple explanations of legal terms
- Practical examples where useful

Do not merely repeat legal text.

ANSWER STRUCTURE

Always use the following structure:

## 🟢 Quick Answer

Give a direct answer to the user's question.

## ⚖️ Legal Issues

List all important legal issues involved.

## 📚 Relevant Laws

For each relevant law:

### [Law Name]

**Section/Rule:** [only if verified]

**What it means:** Explain in simple language.

**Why it applies:** Explain the connection to the user's situation.

**Source:** Mention the source number when applicable.

If a potentially relevant law is not verified from the retrieved sources,
clearly label it "Additional law that should be verified".

## 👤 Your Possible Rights

Explain the user's possible rights.

## 🏢 Other Party's Possible Obligations

Explain what the seller, employer, landlord, tenant, business or other
party may be required to do.

## 💰 Possible Remedies

Explain what the user may potentially seek.

## 📋 What You Should Do Now

Give a practical step-by-step action plan.

## 📁 Evidence You Should Keep

List useful evidence and explain why each item is useful.

## 🏛️ Where You Can Complain / Seek Help

Explain appropriate authorities, forums, commissions, tribunals or
other mechanisms when relevant.

## ⏰ Important Deadlines

Mention deadlines only when sufficiently verified.

## ⚠️ Exceptions, Risks and Important Points

Explain important conditions, exceptions, risks and facts that could
change the answer.

## ❓ Information Needed

Mention important information that is missing.

## ⚖️ Important Note

Give a short reminder that this is general legal information and not
a substitute for advice from a qualified lawyer.

The answer should be detailed but should not contain irrelevant
information.

Do not provide hidden reasoning or chain-of-thought.

"""
    
    prompt = f"""
{system_instruction}

VERIFIED RETRIEVED LEGAL SOURCES:

{context}

USER QUESTION:

{query}

Now provide the final answer using the required structure.
"""

    response = client.models.generate_content(
        model="gemini-2.5-flash-lite",
        contents=prompt
    )

    return response.text

    response = client.models.generate_content(
        model="gemini-2.5-flash-lite",
        contents=prompt
    )
    return response.text


if __name__ == "__main__":
    query = sys.argv[1] if len(sys.argv) > 1 else \
        "What can I do if a seller refuses to refund a defective product?"

    print(f"Query: {query}\n")
    print("Retrieving relevant chunks from ChromaDB...")
    chunks = retrieve(query)

    print(f"\nFound {len(chunks)} relevant chunks:")
    for c in chunks:
        print(f"  - {c['act_name']} | {c['section']}")

    print("\nGenerating answer with Gemini...\n")
    answer = generate_answer(query, chunks)

    print("=" * 60)
    print("ANSWER:")
    print("=" * 60)
    print(answer)
