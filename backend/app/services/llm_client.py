"""Optional OpenAI-compatible LLM client with strict fallback behavior."""

import json
import logging
from typing import Any, Dict

import httpx

from app.core.config import Settings

logger = logging.getLogger("careeriq.llm")


def request_structured_llm_json(
    settings: Settings,
    system_prompt: str,
    user_prompt: str,
    timeout_seconds: float = 15.0,
) -> Dict[str, Any] | None:
    """Call an OpenAI-compatible chat completions endpoint expecting JSON output.

    Returns None whenever no API key is configured or if the remote call fails,
    allowing callers to seamlessly use deterministic NLP/ML fallbacks.
    """
    if not settings.llm_configured:
        return None

    base_url = settings.LLM_BASE_URL.rstrip("/")
    endpoint = f"{base_url}/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.LLM_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.LLM_MODEL,
        "temperature": 0.3,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }

    try:
        with httpx.Client(timeout=timeout_seconds) as client:
            response = client.post(endpoint, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()
        content = data["choices"][0]["message"]["content"]
        parsed = json.loads(content)
        return parsed if isinstance(parsed, dict) else None
    except Exception as exc:
        logger.warning("LLM request failed; falling back to local engine: %s", exc)
        return None
