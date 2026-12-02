import getpass
import os
import uuid
import mysql.connector
from dotenv import load_dotenv
from app.services.auth_service import hash_password

load_dotenv()
email = input("Admin email: ").strip()
name = input("Admin name: ").strip()
password = getpass.getpass("Admin password: ")

conn = mysql.connector.connect(
    host=os.getenv("MYSQL_HOST", "localhost"),
    user=os.getenv("MYSQL_USER", "root"),
    password=os.getenv("MYSQL_PASSWORD"),
    database=os.getenv("MYSQL_DATABASE", "legal_assistant_v2"),
)
cur = conn.cursor()
cur.execute("SELECT id FROM users WHERE email=%s", (email,))
if cur.fetchone():
    raise SystemExit("An account with this email already exists.")
cur.execute(
    "INSERT INTO users (id,email,password_hash,name,role) VALUES (%s,%s,%s,%s,'admin')",
    (str(uuid.uuid4()), email, hash_password(password), name),
)
conn.commit()
cur.close(); conn.close()
print("Admin created successfully.")
