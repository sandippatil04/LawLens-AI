import base64
import os
import re
from io import BytesIO

import requests
from dotenv import load_dotenv

load_dotenv()

SARVAM_API_KEY = os.getenv("SARVAM_API_KEY")
SARVAM_BASE_URL = "https://api.sarvam.ai"

# Sarvam Translate supports 22 Indian languages. This set is also supported
# by the current voice feature for translation + TTS where TTS is available.
SUPPORTED_LANGUAGES = {
    "hi": "hi-IN",
    "mr": "mr-IN",
    "bn": "bn-IN",
    "gu": "gu-IN",
    "kn": "kn-IN",
    "ml": "ml-IN",
    "od": "od-IN",
    "pa": "pa-IN",
    "ta": "ta-IN",
    "te": "te-IN",
}

# Current Bulbul v3 TTS language coverage is narrower than translation.
TTS_LANGUAGES = set(SUPPORTED_LANGUAGES.keys())

LANGUAGE_ALIASES = {
    "en": "en-IN", "hi": "hi-IN", "mr": "mr-IN", "bn": "bn-IN",
    "gu": "gu-IN", "kn": "kn-IN", "ml": "ml-IN", "od": "od-IN",
    "pa": "pa-IN", "ta": "ta-IN", "te": "te-IN",
}

def normalize_language_code(code: str) -> str:
    return LANGUAGE_ALIASES.get(code, code)


class SarvamServiceError(Exception):
    pass


def _require_key():
    if not SARVAM_API_KEY:
        raise SarvamServiceError(
            "Multilingual service is not configured. Add SARVAM_API_KEY to backend/.env."
        )


def _headers():
    _require_key()
    return {
        "api-subscription-key": SARVAM_API_KEY,
    }


def _raise_for_sarvam(response):
    if response.ok:
        return
    if response.status_code == 402:
        raise SarvamServiceError(
            "Sarvam AI credits are exhausted. Please add Sarvam credits or select English."
        )
    if response.status_code == 403:
        raise SarvamServiceError(
            "Sarvam AI rejected the API key. Check SARVAM_API_KEY in backend/.env."
        )
    if response.status_code == 429:
        raise SarvamServiceError(
            "Sarvam AI rate limit reached. Please wait and try again, or select English."
        )
    try:
        detail = response.json()
        message = detail.get("message") or detail.get("detail") or str(detail)
    except Exception:
        message = response.text[:300]
    raise SarvamServiceError(f"Sarvam AI error ({response.status_code}): {message}")


def _split_for_translation(text: str, max_chars: int = 1800) -> list[str]:
    text = text.strip()
    if not text:
        return []

    if len(text) <= max_chars:
        return [text]

    # Keep paragraphs/sentences intact where possible.
    pieces = re.split(r"(?<=[.!?।])\s+|\n+", text)
    chunks = []
    current = ""

    for piece in pieces:
        piece = piece.strip()
        if not piece:
            continue

        if len(piece) > max_chars:
            words = piece.split()
            for word in words:
                candidate = f"{current} {word}".strip()
                if len(candidate) > max_chars and current:
                    chunks.append(current)
                    current = word
                else:
                    current = candidate
            continue

        candidate = f"{current}\n{piece}".strip()
        if len(candidate) > max_chars and current:
            chunks.append(current)
            current = piece
        else:
            current = candidate

    if current:
        chunks.append(current)

    return chunks


def translate_text(text: str, target_code: str, source_code: str = "en-IN") -> str:
    if not text.strip():
        return text

    source_code = normalize_language_code(source_code)
    target_code = normalize_language_code(target_code)

    if source_code == target_code:
        return text

    translated = []
    for chunk in _split_for_translation(text):
        response = requests.post(
            f"{SARVAM_BASE_URL}/translate",
            headers={**_headers(), "Content-Type": "application/json"},
            json={
                "input": chunk,
                "source_language_code": source_code,
                "target_language_code": target_code,
                "model": "sarvam-translate:v1",
            },
            timeout=45,
        )
        _raise_for_sarvam(response)
        data = response.json()
        translated.append(data.get("translated_text", ""))

    return "\n".join(x for x in translated if x).strip()


def speech_to_english(
    file_bytes: bytes,
    filename: str,
    content_type: str | None = None,
    language_code: str = "hi-IN",
) -> tuple[str, str]:
    """Return (original-language transcript, English transcript)."""
    normalized_content_type = (content_type or "audio/webm").split(";", 1)[0].strip().lower()
    language_code = normalize_language_code(language_code)

    files = {
        "file": (
            filename or "voice.webm",
            BytesIO(file_bytes),
            normalized_content_type,
        )
    }

    # First transcribe in the user's selected language so the UI can show
    # exactly what the user said. Then translate that text to English for the
    # existing LawLens RAG pipeline.
    response = requests.post(
        f"{SARVAM_BASE_URL}/speech-to-text",
        headers=_headers(),
        files=files,
        data={
            "model": "saaras:v3",
            "mode": "transcribe",
            "language_code": language_code,
        },
        timeout=60,
    )
    _raise_for_sarvam(response)
    data = response.json()
    original_text = (data.get("transcript") or "").strip()

    if not original_text:
        raise SarvamServiceError("Sarvam could not understand the audio.")

    english_text = translate_text(
        original_text,
        target_code="en-IN",
        source_code=language_code,
    )

    if not english_text:
        raise SarvamServiceError("Could not translate the voice input to English.")

    return original_text, english_text

def text_to_speech(text: str, language_code: str) -> list[str]:
    """
    Returns WAV audio chunks as base64 strings.
    Bulbul v3 accepts up to 2500 characters per request.
    """
    language_code = normalize_language_code(language_code)
    # TTS_LANGUAGES contains short UI ids; accept their full Sarvam codes too.
    if language_code not in set(SUPPORTED_LANGUAGES.values()):
        return []

    audios = []
    for chunk in _split_for_translation(text, max_chars=2300):
        response = requests.post(
            f"{SARVAM_BASE_URL}/text-to-speech",
            headers={**_headers(), "Content-Type": "application/json"},
            json={
                "text": chunk,
                "target_language_code": language_code,
                "language_code": language_code,
                "model": "bulbul:v3",
                "speaker": "shubh",
            },
            timeout=60,
        )
        _raise_for_sarvam(response)
        data = response.json()
        for audio in data.get("audios", []):
            if audio:
                audios.append(audio)

    return audios
