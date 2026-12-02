from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import query, auth, history, contract, report, document, directory, multilingual, lawyer, admin, feedback, payments, agent

app = FastAPI(
    title="AI Legal Assistant for Indian Law",
    description="RAG-based legal Q&A API",
    version="0.1.0"
)

# Allow the separate LawLens React frontends to call this API during local development.
# User: 5173 | Lawyer: 5174 | Admin: 5175
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", "http://127.0.0.1:5173",
        "http://localhost:5174", "http://127.0.0.1:5174",
        "http://localhost:5175", "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(query.router, prefix="/api", tags=["query"])
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(history.router, prefix="/api", tags=["history"])
app.include_router(contract.router, prefix="/api", tags=["contract"])
app.include_router(report.router, prefix="/api", tags=["report"])
app.include_router(document.router, prefix="/api", tags=["documents"])
app.include_router(directory.router, prefix="/api", tags=["directory"])


def ensure_marketplace_schema():
    from app.db.database import get_connection
    conn = get_connection(); cur = conn.cursor()
    try:
        cur.execute("""SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='lawyer_bookings' AND column_name='payment_status'""")
        if cur.fetchone()[0] == 0:
            cur.execute("ALTER TABLE lawyer_bookings ADD COLUMN payment_status ENUM('unpaid','paid','refunded','failed') NOT NULL DEFAULT 'unpaid', ADD COLUMN paid_at TIMESTAMP NULL")
        cur.execute("""CREATE TABLE IF NOT EXISTS lawyer_payments (
            id VARCHAR(36) PRIMARY KEY, booking_id VARCHAR(36) NOT NULL, user_id VARCHAR(36) NOT NULL, lawyer_id VARCHAR(36) NOT NULL,
            order_id VARCHAR(100) NOT NULL, payment_id VARCHAR(100), signature VARCHAR(255), amount DECIMAL(12,2) NOT NULL, currency VARCHAR(10) NOT NULL DEFAULT 'INR',
            status ENUM('created','paid','failed','refunded') NOT NULL DEFAULT 'created', paid_at TIMESTAMP NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uq_payment_order(order_id), UNIQUE KEY uq_payment_booking_created(booking_id),
            FOREIGN KEY (booking_id) REFERENCES lawyer_bookings(id) ON DELETE CASCADE, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE, FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE
        )""")
        cur.execute("""CREATE TABLE IF NOT EXISTS lawyer_settings (
            lawyer_id VARCHAR(36) PRIMARY KEY,
            new_requests BOOLEAN NOT NULL DEFAULT TRUE,
            booking_reminders BOOLEAN NOT NULL DEFAULT TRUE,
            reviews BOOLEAN NOT NULL DEFAULT TRUE,
            marketing BOOLEAN NOT NULL DEFAULT FALSE,
            auto_accept BOOLEAN NOT NULL DEFAULT FALSE,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE
        )""")
        conn.commit()
    finally:
        cur.close(); conn.close()

ensure_marketplace_schema()

from app.agent.service import ensure_agent_schema
ensure_agent_schema()


@app.get("/")
def root():
    return {"status": "AI Legal Assistant API is running"}


@app.get("/health")
def health_check():
    return {"status": "ok"}

app.include_router(multilingual.router, prefix="/api", tags=["multilingual"])
app.include_router(lawyer.router, prefix="/api", tags=["lawyers"])
app.include_router(admin.router, prefix="/api", tags=["admin"])
app.include_router(feedback.router, prefix="/api", tags=["feedback"])
app.include_router(payments.router, prefix="/api", tags=["payments"])
app.include_router(agent.router, prefix="/api", tags=["agent"])
