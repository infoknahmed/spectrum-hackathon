import os
import logging
from typing import List, Dict, Any, Optional
import litellm
from litellm import acompletion

from .retry import call_with_retry
from .breaker import CircuitBreaker
from .golden_cache import GoldenCache

logger = logging.getLogger(__name__)
litellm.drop_params = True

# We updated the Gemini model name to the currently supported 'gemini-2.5-flash'
# We temporarily disabled DeepSeek because your account has 0 credits.
CHAIN = [
    {
        "name": "gemini", 
        "model": os.getenv("GEMINI_MODEL", "gemini/gemini-2.5-flash"),
        "key": os.getenv("GEMINI_API_KEY")
    },
    # {
    #     "name": "deepseek", 
    #     "model": os.getenv("DEEPSEEK_MODEL", "deepseek/deepseek-chat"),
    #     "key": os.getenv("DEEPSEEK_API_KEY")
    # }
]

breakers = {provider["name"]: CircuitBreaker(provider["name"]) for provider in CHAIN}

async def complete(
    messages: List[Dict[str, str]], 
    cache_key: Optional[str] = None,
    timeout_seconds: int = 15
) -> Dict[str, Any]:
    
    cache_mode = os.getenv("GOLDEN_MODE", "auto").lower()
    golden = GoldenCache(os.getenv("GOLDEN_DIR", "golden"), cache_mode)
    
    if cache_mode == "replay" and cache_key:
        cached_text = await golden.get(cache_key)
        if cached_text:
            return {"text": cached_text, "provider": "golden-cache", "degraded": True}

    for i, provider in enumerate(CHAIN):
        provider_name = provider["name"]
        
        if not provider["key"] or provider["key"].startswith("PASTE_YOUR"):
            logger.warning(f"Skipping {provider_name}: No valid API key found.")
            continue

        breaker = breakers[provider_name]
        if not breaker.allow_request():
            logger.warning(f"Skipping {provider_name}: Circuit breaker is OPEN.")
            continue

        try:
            async def _call():
                return await acompletion(
                    model=provider["model"],
                    messages=messages,
                    api_key=provider["key"],
                    timeout=timeout_seconds
                )

            response = await call_with_retry(_call)
            text = response.choices[0].message.content
            breaker.record_success()
            
            if cache_mode == "record" and cache_key:
                await golden.save(cache_key, text)
                
            degraded = (i > 0)
            return {"text": text, "provider": provider_name, "degraded": degraded}

        except Exception as e:
            logger.error(f"Provider {provider_name} failed: {str(e)}")
            breaker.record_failure()
            continue

    if cache_key:
        cached_text = await golden.get(cache_key)
        if cached_text:
            logger.warning("All providers failed. Serving from Golden Cache.")
            return {"text": cached_text, "provider": "golden-cache", "degraded": True}

    raise Exception("All AI providers and Golden Cache failed.")