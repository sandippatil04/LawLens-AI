from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel

from app.dependencies.auth import get_current_user
from app.services.retriever import retrieve_chunks
from app.services.generation import generate_answer
from app.services.history_service import save_exchange, get_recent_history
from app.services.multilingual_service import (
    SUPPORTED_LANGUAGES,
    TTS_LANGUAGES,
    SarvamServiceError,
    speech_to_english,
    text_to_speech,
    translate_text,
)

router = APIRouter()


class MultilingualQueryRequest(BaseModel):
    query: str
    language: str = "hi"
    category: str = "consumer"
    top_k: int = 5
    speak: bool = True
    input_is_english: bool = False


class TTSRequest(BaseModel):
    text: str
    language: str = "hi"


def _validate_language(language: str):
    if language == "en":
        return "en-IN"
    if language not in SUPPORTED_LANGUAGES:
        raise HTTPException(status_code=400, detail="Unsupported language.")
    return SUPPORTED_LANGUAGES[language]


def _run_existing_legal_pipeline(query: str, category: str, top_k: int, user_id: int):
    recent_history = get_recent_history(user_id, category, limit=3)
    chunks = retrieve_chunks(query, category, k=top_k)
    result = generate_answer(query, chunks, chat_history=recent_history)

    sources = []
    cited_chunk_ids = []
    if result["in_scope"]:
        sources = [
            {
                "chunk_id": c["chunk_id"],
                "act_name": c["act_name"],
                "section": c["section"],
                "text_snippet": c["text"][:200] + ("..." if len(c["text"]) > 200 else ""),
            }
            for c in chunks
        ]
        cited_chunk_ids = [c["chunk_id"] for c in chunks]

    save_exchange(
        user_id=user_id,
        query=query,
        response=result["answer"],
        category=category,
        cited_chunk_ids=cited_chunk_ids,
    )

    return result, sources


@router.post("/multilingual/query")
def multilingual_query(
    request: MultilingualQueryRequest,
    current_user: dict = Depends(get_current_user),
):
    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    target_code = _validate_language(request.language)
    user_id = current_user["user_id"]

    # IMPORTANT: English completely bypasses Sarvam.
    if request.language == "en":
        result, sources = _run_existing_legal_pipeline(
            request.query.strip(),
            request.category,
            request.top_k,
            user_id,
        )
        return {
            "answer": result["answer"],
            "display_answer": result["answer"],
            "original_query": request.query.strip(),
            "english_query": request.query.strip(),
            "language": "en",
            "sources": sources,
            "follow_up_questions": result["follow_up_questions"],
            "in_scope": result["in_scope"],
            "audio": [],
            "tts_supported": False,
        }

    try:
        if request.input_is_english:
            english_query = request.query.strip()
        else:
            english_query = translate_text(
                request.query.strip(),
                target_code="en-IN",
                source_code=target_code,
            )

        result, sources = _run_existing_legal_pipeline(
            english_query,
            request.category,
            request.top_k,
            user_id,
        )

        display_answer = translate_text(
            result["answer"],
            target_code=target_code,
            source_code="en-IN",
        )

        audios = []
        if request.speak and result["answer"].strip() and request.language in TTS_LANGUAGES:
            audios = text_to_speech(display_answer, target_code)

        return {
            "answer": result["answer"],
            "display_answer": display_answer,
            "original_query": request.query.strip(),
            "english_query": english_query,
            "language": request.language,
            "sources": sources,
            "follow_up_questions": result["follow_up_questions"],
            "in_scope": result["in_scope"],
            "audio": audios,
            "tts_supported": request.language in TTS_LANGUAGES,
        }

    except SarvamServiceError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Multilingual service failed: {exc}",
        )


@router.post("/multilingual/speech-to-text")
async def multilingual_speech_to_text(
    file: UploadFile = File(...),
    language: str = "hi",
    current_user: dict = Depends(get_current_user),
):
    _validate_language(language)

    if language == "en":
        raise HTTPException(
            status_code=400,
            detail="English voice uses browser speech recognition and does not need Sarvam.",
        )

    try:
        audio_bytes = await file.read()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Empty audio file.")

        # The frontend uses short language ids (e.g. "mr"), but Sarvam
        # requires the full BCP-47 code (e.g. "mr-IN").
        original_text, english_text = speech_to_english(
            audio_bytes,
            file.filename or "voice.webm",
            file.content_type,
            _validate_language(language),
        )

        return {
            "text": english_text,
            "original_text": original_text,
            "language": language,
        }
    except SarvamServiceError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Voice processing failed: {exc}")


@router.post("/multilingual/tts")
def multilingual_tts(
    request: TTSRequest,
    current_user: dict = Depends(get_current_user),
):
    language = request.language
    target_code = _validate_language(language)

    if language == "en":
        raise HTTPException(
            status_code=400,
            detail="English TTS is handled locally by the browser.",
        )

    if language not in TTS_LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail="Audio playback is not available for this language.",
        )

    try:
        return {
            "language": language,
            "audio": text_to_speech(request.text, target_code),
        }
    except SarvamServiceError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"TTS failed: {exc}")
