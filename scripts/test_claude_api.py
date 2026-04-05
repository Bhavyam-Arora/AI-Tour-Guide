"""
Phase 1 validation — bare Claude API call.
Run: python scripts/test_claude_api.py
Expected: Claude responds with a greeting or follow-up question.
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from dotenv import load_dotenv
import anthropic

load_dotenv(os.path.join(os.path.dirname(__file__), "..", "backend", ".env"))


def main() -> None:
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        print("ERROR: ANTHROPIC_API_KEY not set in backend/.env")
        sys.exit(1)

    client = anthropic.Anthropic(api_key=api_key)

    print("Sending test message to Claude...")
    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=100,
        messages=[{"role": "user", "content": "Say hello in one sentence."}],
    )
    print("Response:", response.content[0].text)
    print("\nClaude API connection: OK")


if __name__ == "__main__":
    main()
