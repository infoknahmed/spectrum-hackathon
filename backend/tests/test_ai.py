import asyncio
import os
import sys
from dotenv import load_dotenv

# Add the project root to sys.path so it can find the backend module
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from backend.app.ai.chain import complete

load_dotenv()

async def main():
    print("--- TEST 1: LIVE CONNECTION ---")
    print("Testing primary provider (Gemini)...")
    try:
        res = await complete([{"role": "user", "content": "Say 'System Online'"}], cache_key="test_live")
        print(f"Provider: {res['provider']} | Degraded: {res['degraded']}")
        print(f"Response: {res['text']}\n")
    except Exception as e:
        print(f"Test 1 Failed: {e}\n")

    print("--- TEST 2: CHAOS TEST (SIMULATING API FAILURE) ---")
    print("Forcing Gemini to fail by using a bad model name...")
    os.environ["GEMINI_MODEL"] = "bad-model-name-123"
    try:
        res = await complete([{"role": "user", "content": "Say 'Fallback Active'"}], cache_key="test_fallback")
        print(f"Provider: {res['provider']} | Degraded: {res['degraded']}")
        print(f"Response: {res['text']}\n")
    except Exception as e:
        print(f"Test 2 Failed: {e}\n")

if __name__ == "__main__":
    asyncio.run(main())