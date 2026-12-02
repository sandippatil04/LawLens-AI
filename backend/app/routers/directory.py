from fastapi import APIRouter, Depends, HTTPException, Query
from app.dependencies.auth import get_current_user

import os
import requests
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

GEOAPIFY_API_KEY = os.getenv("GEOAPIFY_API_KEY")

# Search radius: 10 km
SEARCH_RADIUS = 100000


def _geocode_location(location: str):
    """
    Convert a location such as 'Nashik' into latitude and longitude.
    """

    if not GEOAPIFY_API_KEY:
        raise RuntimeError("GEOAPIFY_API_KEY is not configured")

    url = "https://api.geoapify.com/v1/geocode/search"

    params = {
        "text": location,
        "filter": "countrycode:in",
        "limit": 1,
        "apiKey": GEOAPIFY_API_KEY,
    }

    response = requests.get(
        url,
        params=params,
        timeout=15
    )

    response.raise_for_status()

    data = response.json()

    if not data.get("features"):
        raise ValueError(f"Location not found: {location}")

    properties = data["features"][0]["properties"]

    return {
        "latitude": properties["lat"],
        "longitude": properties["lon"],
        "formatted": properties.get("formatted", location),
    }


def _geoapify_places(
    category: str,
    latitude: float,
    longitude: float,
    limit: int = 20,
    name: str | None = None
):
    """
    Search nearby places using Geoapify Places API.
    """

    if not GEOAPIFY_API_KEY:
        raise RuntimeError("GEOAPIFY_API_KEY is not configured")

    url = "https://api.geoapify.com/v2/places"

    params = {
        "categories": category,
        "filter": f"circle:{longitude},{latitude},{SEARCH_RADIUS}",
        "bias": f"proximity:{longitude},{latitude}",
        "limit": limit,
        "lang": "en",
        "apiKey": GEOAPIFY_API_KEY,
    }

    # Used mainly for court searches
    if name:
        params["name"] = name

    response = requests.get(
        url,
        params=params,
        timeout=15
    )

    response.raise_for_status()

    return response.json()


def _format_places(data: dict, kind: str):
    """
    Convert Geoapify response into the same format
    expected by the existing React Finder.
    """

    items = []

    for feature in data.get("features", []):
        properties = feature.get("properties", {})

        latitude = properties.get("lat")
        longitude = properties.get("lon")

        if latitude is None or longitude is None:
            continue

        name = (
            properties.get("name")
            or properties.get("address_line1")
            or properties.get("formatted")
            or "Unnamed place"
        )

        address = (
            properties.get("formatted")
            or properties.get("address_line2")
            or properties.get("address_line1")
            or ""
        )

        items.append(
            {
                "id": properties.get("place_id"),
                "name": name,
                "address": address,
                "latitude": str(latitude),
                "longitude": str(longitude),
                "type": kind,
                "distance": properties.get("distance"),
            }
        )

    return items


@router.get("/directory/places")
def places(
    kind: str = Query("police"),
    location: str = Query("India"),
    current_user: dict = Depends(get_current_user)
):
    """
    Find nearby police stations, courts or lawyers.

    Existing endpoint:
    GET /api/directory/places?kind=police&location=Nashik
    """

    if kind not in {"police", "court", "lawyer"}:
        raise HTTPException(
            status_code=400,
            detail="kind must be police, court, or lawyer"
        )

    if not GEOAPIFY_API_KEY:
        raise HTTPException(
            status_code=500,
            detail="Geoapify API key is not configured"
        )

    try:

        # ---------------------------------------------------------
        # 1. Convert location name -> latitude/longitude
        # ---------------------------------------------------------

        location_data = _geocode_location(location)

        latitude = location_data["latitude"]
        longitude = location_data["longitude"]

        # ---------------------------------------------------------
        # 2. Select Geoapify category
        # ---------------------------------------------------------

        if kind == "police":

            # Geoapify category for police services
            category = "service.police"

            data = _geoapify_places(
                category=category,
                latitude=latitude,
                longitude=longitude,
                limit=20
            )

        elif kind == "lawyer":

            # Geoapify category for lawyer offices
            category = "office.lawyer"

            data = _geoapify_places(
                category=category,
                latitude=latitude,
                longitude=longitude,
                limit=20
            )

        else:

            # Courts can be inconsistently categorized in map data.
            # Start with government offices/buildings whose names
            # contain "court".
            category = "office.government"

            data = _geoapify_places(
                category=category,
                latitude=latitude,
                longitude=longitude,
                limit=20,
                name="court"
            )

        # ---------------------------------------------------------
        # 3. Convert Geoapify response to existing format
        # ---------------------------------------------------------

        items = _format_places(data, kind)

        return {
            "items": items,
            "location": location_data["formatted"],
            "count": len(items)
        }

    except requests.RequestException as exc:

        raise HTTPException(
            status_code=502,
            detail=f"Geoapify request failed: {exc}"
        )

    except Exception as exc:

        raise HTTPException(
            status_code=502,
            detail=f"Directory search unavailable: {exc}"
        )