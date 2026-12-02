from typing import Any
from app.db.database import get_connection



def get_search_catalog() -> dict[str, list[str]]:
    """Read real search categories and locations from the current database.

    This is intentionally data-driven: no list of lawyer categories or cities is
    hardcoded in the agent. Missing optional tables/columns are skipped safely.
    """
    catalog: dict[str, list[str]] = {
        "specializations": [],
        "practice_areas": [],
        "cities": [],
        "states": [],
        "countries": [],
    }
    conn = get_connection()
    cur = conn.cursor()
    try:
        queries = {
            "specializations": "SELECT DISTINCT specialization FROM lawyers WHERE specialization IS NOT NULL AND TRIM(specialization) <> '' ORDER BY specialization LIMIT 200",
            "practice_areas": "SELECT DISTINCT practice_area FROM lawyer_practice_areas WHERE practice_area IS NOT NULL AND TRIM(practice_area) <> '' ORDER BY practice_area LIMIT 300",
            "cities": "SELECT DISTINCT city FROM lawyers WHERE city IS NOT NULL AND TRIM(city) <> '' ORDER BY city LIMIT 500",
            "states": "SELECT DISTINCT state FROM lawyers WHERE state IS NOT NULL AND TRIM(state) <> '' ORDER BY state LIMIT 300",
        }
        for key, sql in queries.items():
            try:
                cur.execute(sql)
                catalog[key] = [str(row[0]).strip() for row in cur.fetchall() if row and row[0] and str(row[0]).strip()]
            except Exception:
                # A missing optional table/column should not break lawyer search.
                catalog[key] = []
        # Only advertise country as searchable if the current schema actually has
        # a country column. Do not infer a lawyer's country from their city name.
        try:
            cur.execute("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='lawyers' AND COLUMN_NAME='country'")
            has_country = cur.fetchone() is not None
            if has_country:
                cur.execute("SELECT DISTINCT country FROM lawyers WHERE country IS NOT NULL AND TRIM(country) <> '' ORDER BY country LIMIT 200")
                catalog["countries"] = [str(row[0]).strip() for row in cur.fetchall() if row and row[0] and str(row[0]).strip()]
        except Exception:
            catalog["countries"] = []
        return catalog
    finally:
        cur.close()
        conn.close()


def search_lawyers(
    city: str | None = None,
    specialization: str | None = None,
    cities: list[str] | None = None,
    state: str | None = None,
    max_fee: float | None = None,
    language: str | None = None,
    min_experience: int | None = None,
) -> dict[str, Any]:
    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    try:
        where = ["l.verification_status='verified'"]
        params: list[Any] = []
        requested_cities = [c.strip() for c in (cities or []) if isinstance(c, str) and c.strip()]
        if city and not requested_cities:
            requested_cities = [city.strip()]
        if requested_cities:
            city_clauses = []
            for requested_city in requested_cities:
                city_clauses.append("l.city LIKE %s")
                params.append(f"%{requested_city}%")
            where.append("(" + " OR ".join(city_clauses) + ")")
        if state:
            where.append("l.state LIKE %s")
            params.append(f"%{state}%")
        if specialization:
            where.append("(l.specialization LIKE %s OR EXISTS (SELECT 1 FROM lawyer_practice_areas pa WHERE pa.lawyer_id=l.id AND pa.practice_area LIKE %s))")
            like = f"%{specialization}%"
            params.extend([like, like])
        if max_fee is not None:
            where.append("COALESCE((SELECT MIN(s.price) FROM lawyer_services s WHERE s.lawyer_id=l.id AND s.is_active=TRUE), l.consultation_fee, 0) <= %s")
            params.append(max_fee)
        if language:
            where.append("EXISTS (SELECT 1 FROM lawyer_languages ll WHERE ll.lawyer_id=l.id AND ll.language LIKE %s)")
            params.append(f"%{language}%")
        if min_experience is not None:
            where.append("l.experience_years >= %s")
            params.append(min_experience)

        sql = f"""SELECT l.id, l.full_name, l.profile_photo, l.experience_years,
                   l.specialization, l.city, l.state, l.consultation_fee,
                   l.rating, l.total_reviews, l.verification_status, l.availability_status,
                   COALESCE((SELECT MIN(s.price) FROM lawyer_services s WHERE s.lawyer_id=l.id AND s.is_active=TRUE), l.consultation_fee, 0) AS effective_fee
                   FROM lawyers l
                   WHERE {' AND '.join(where)}
                   ORDER BY l.rating DESC, l.total_reviews DESC, l.created_at DESC
                   LIMIT 20"""
        cur.execute(sql, params)
        rows = cur.fetchall()
        for row in rows:
            cur.execute("SELECT language FROM lawyer_languages WHERE lawyer_id=%s", (row["id"],))
            row["languages"] = [x["language"] for x in cur.fetchall()]
            cur.execute("SELECT practice_area FROM lawyer_practice_areas WHERE lawyer_id=%s", (row["id"],))
            row["practice_areas"] = [x["practice_area"] for x in cur.fetchall()]

        # Make decimal values JSON friendly.
        for row in rows:
            if row.get("consultation_fee") is not None:
                row["consultation_fee"] = float(row["consultation_fee"])
            if row.get("effective_fee") is not None:
                row["effective_fee"] = float(row["effective_fee"])
            if row.get("rating") is not None:
                row["rating"] = float(row["rating"])

        return {"type": "lawyer_search", "items": rows, "count": len(rows)}
    finally:
        cur.close()
        conn.close()


def get_lawyer_details(lawyer_id: str | None = None, lawyer_index: int | None = None, previous_results: list[dict] | None = None) -> dict:
    if not lawyer_id and lawyer_index is not None and previous_results:
        if 0 <= lawyer_index < len(previous_results):
            lawyer_id = previous_results[lawyer_index].get("id")
    if not lawyer_id:
        return {"type": "lawyer_details", "found": False, "reason": "No lawyer was selected from the current conversation."}

    conn = get_connection()
    cur = conn.cursor(dictionary=True)
    try:
        cur.execute("SELECT * FROM lawyers WHERE id=%s AND verification_status='verified'", (lawyer_id,))
        lawyer = cur.fetchone()
        if not lawyer:
            return {"type": "lawyer_details", "found": False, "reason": "Verified lawyer not found."}
        cur.execute("SELECT id,service_type,price,duration_minutes,is_active FROM lawyer_services WHERE lawyer_id=%s AND is_active=TRUE", (lawyer_id,))
        services = cur.fetchall()
        for s in services:
            if s.get("price") is not None:
                s["price"] = float(s["price"])
        cur.execute("SELECT practice_area FROM lawyer_practice_areas WHERE lawyer_id=%s", (lawyer_id,))
        lawyer["practice_areas"] = [x["practice_area"] for x in cur.fetchall()]
        cur.execute("SELECT language FROM lawyer_languages WHERE lawyer_id=%s", (lawyer_id,))
        lawyer["languages"] = [x["language"] for x in cur.fetchall()]
        lawyer["services"] = services
        if lawyer.get("consultation_fee") is not None:
            lawyer["consultation_fee"] = float(lawyer["consultation_fee"])
        if lawyer.get("rating") is not None:
            lawyer["rating"] = float(lawyer["rating"])
        return {"type": "lawyer_details", "found": True, "lawyer": lawyer}
    finally:
        cur.close()
        conn.close()
