from app.db.database import get_connection
from app.db.chroma_client import get_collection
from google import genai
import os
from dotenv import load_dotenv

load_dotenv()

# Test MySQL
conn = get_connection()
print("MySQL connected:", conn.is_connected())
conn.close()

# Test ChromaDB
collection = get_collection("test")
collection.add(documents=["This is a test law chunk"], ids=["test1"])
result = collection.query(query_texts=["test law"], n_results=1)
print("ChromaDB working:", result["documents"])

# Test Gemini — new SDK
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
response = client.models.generate_content(
    model="gemini-2.5-flash-lite",
    contents="Say hello in one word"
)
print("Gemini working:", response.text)