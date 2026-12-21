import os
import unittest
import sys
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agentmesh.providers import (
    ChatResponse,
    FallbackProvider,
    ProviderAuthError,
    ProviderRateLimited,
    ProviderUnavailable,
    ScriptedProvider,
    build_provider_chain,
)


class ProviderFallbackTests(unittest.TestCase):
    def test_fallback_on_429(self):
        first = ScriptedProvider([ProviderRateLimited("limited", "3")])
        second = ScriptedProvider([ChatResponse(content="backup")])
        chain = FallbackProvider([first, second])
        self.assertEqual(chain.complete([], []).content, "backup")
        self.assertEqual(first.calls, 1)
        self.assertEqual(second.calls, 1)

    def test_401_disables_provider_without_same_request_fallback(self):
        first = ScriptedProvider([ProviderAuthError("bad key")])
        second = ScriptedProvider([ChatResponse(content="second request")])
        chain = FallbackProvider([first, second])
        with self.assertRaises(ProviderAuthError):
            chain.complete([], [])
        self.assertEqual(second.calls, 0)
        self.assertEqual(chain.public_status()[0]["state"], "disabled_after_auth_error")
        self.assertEqual(chain.complete([], []).content, "second request")

    def test_two_provider_chain_when_first_always_fails(self):
        first = ScriptedProvider([ProviderUnavailable("offline")])
        second = ScriptedProvider([ChatResponse(content="available")])
        chain = FallbackProvider([first, second])
        self.assertEqual(chain.complete([], []).content, "available")
        self.assertEqual(first.calls, 1)
        self.assertEqual(second.calls, 1)

    def test_empty_chain_error(self):
        env = {
            "AGENTMESH_PROVIDERS": "groq:openai/gpt-oss-120b:https://api.groq.com/openai/v1",
            "AGENTMESH_API_KEY_GROQ": "",
            "GROQ_API_KEY": "",
        }
        with patch.dict(os.environ, env, clear=False):
            with self.assertRaisesRegex(RuntimeError, "No model providers"):
                build_provider_chain()


if __name__ == "__main__":
    unittest.main()
