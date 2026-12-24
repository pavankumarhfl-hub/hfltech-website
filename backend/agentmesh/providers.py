from __future__ import annotations

import json
import logging
import os
import re
import socket
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from typing import Any, Protocol, Iterator


@dataclass(frozen=True)
class ToolCall:
    id: str
    name: str
    arguments: dict[str, Any]


@dataclass(frozen=True)
class ChatMessage:
    role: str
    content: str


@dataclass(frozen=True)
class ChatResponse:
    content: str = ""
    tool_calls: tuple[ToolCall, ...] = ()
    raw: dict[str, Any] = field(default_factory=dict)


class Provider(Protocol):
    def complete(self, messages: list[dict[str, Any]], tools: list[dict[str, Any]]) -> ChatResponse: ...


class ProviderError(RuntimeError):
    def __init__(self, message: str, retry_after: str | None = None) -> None:
        super().__init__(message)
        self.retry_after = retry_after


class ProviderRateLimited(ProviderError):
    pass


class ProviderTimeout(ProviderError):
    pass


class ProviderUnavailable(ProviderError):
    pass


class ProviderAuthError(ProviderError):
    pass


class OpenAICompatibleProvider:
    """OpenAI-compatible chat client with sanitized transport errors."""
    def __init__(self, model: str, base_url: str = "https://api.openai.com/v1", api_key: str | None = None, timeout: float = 60.0, require_key: bool = True, name: str = "custom") -> None:
        self.name = name
        self.model, self.base_url, self.api_key, self.timeout = model, base_url.rstrip("/"), api_key or os.getenv("OPENAI_API_KEY"), timeout
        if require_key and not self.api_key:
            raise ValueError("API key is required")

    def _request(self, body: dict[str, Any]):
        headers = {"Content-Type": "application/json", "Accept": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        req = urllib.request.Request(f"{self.base_url}/chat/completions", data=json.dumps(body).encode(), headers=headers, method="POST")
        try:
            return urllib.request.urlopen(req, timeout=self.timeout)
        except urllib.error.HTTPError as exc:
            retry_after = exc.headers.get("Retry-After") if exc.headers else None
            if exc.code == 429:
                raise ProviderRateLimited("Model provider rate limit reached.", retry_after) from None
            if exc.code in (401, 403):
                raise ProviderAuthError("Model provider authentication failed. Check the configured API key.", retry_after) from None
            if 500 <= exc.code <= 599:
                raise ProviderUnavailable("Model provider is temporarily unavailable.", retry_after) from None
            raise ProviderUnavailable(f"Model provider returned HTTP {exc.code}.", retry_after) from None
        except socket.timeout:
            raise ProviderTimeout("Model provider request timed out.") from None
        except urllib.error.URLError as exc:
            if isinstance(exc.reason, socket.timeout):
                raise ProviderTimeout("Model provider request timed out.") from None
            raise ProviderUnavailable("Could not connect to the model provider.") from None

    def complete(self, messages: list[dict[str, Any]], tools: list[dict[str, Any]]) -> ChatResponse:
        body: dict[str, Any] = {"model": self.model, "messages": messages}
        if tools:
            body["tools"] = tools
            body["tool_choice"] = "auto"
        with self._request(body) as response:
            data = json.loads(response.read())
        msg = data["choices"][0]["message"]
        parsed = []
        for call in msg.get("tool_calls", []):
            fn = call.get("function") or {}
            raw = fn.get("arguments") or "{}"
            try:
                args = json.loads(raw) if isinstance(raw, str) else raw
            except (TypeError, json.JSONDecodeError):
                args = {}
            parsed.append(ToolCall(call["id"], fn.get("name", ""), args))
        return ChatResponse(msg.get("content") or "", tuple(parsed), data)

    def stream(self, messages: list[dict[str, Any]]) -> Iterator[str]:
        body = {"model": self.model, "messages": messages, "stream": True}
        with self._request(body) as response:
            for raw in response:
                line = raw.decode("utf-8", "replace").strip()
                if not line.startswith("data:"):
                    continue
                payload = line[5:].strip()
                if payload == "[DONE]":
                    break
                try:
                    delta = json.loads(payload).get("choices", [{}])[0].get("delta", {}).get("content")
                    if delta:
                        yield delta
                except json.JSONDecodeError:
                    continue


class FallbackProvider:
    """Try configured providers in order; permanently disable auth failures."""
    def __init__(self, providers: list[OpenAICompatibleProvider], statuses: list[dict[str, str]] | None = None) -> None:
        self.providers = list(providers)
        self.statuses = list(statuses or [])
        self._disabled: set[int] = set()
        self._logged: set[int] = set()
        self._logger = logging.getLogger("agentmesh.providers")

    def complete(self, messages: list[dict[str, Any]], tools: list[dict[str, Any]]) -> ChatResponse:
        last_error: ProviderError | None = None
        attempts = 0
        for index, provider in enumerate(self.providers):
            if index in self._disabled or attempts >= len(self.providers):
                continue
            attempts += 1
            try:
                return provider.complete(messages, tools)
            except ProviderAuthError as exc:
                self._disabled.add(index)
                if index not in self._logged:
                    self._logger.error("Provider %s disabled after authentication failure: %s", provider.name, str(exc))
                    self._logged.add(index)
                self._set_state(provider.name, "disabled_after_auth_error")
                last_error = exc
                continue
            except (ProviderRateLimited, ProviderUnavailable, ProviderTimeout) as exc:
                last_error = exc
        if last_error:
            raise last_error
        raise ProviderUnavailable("No configured model provider is available.")

    def _set_state(self, name: str, state: str) -> None:
        for item in self.statuses:
            if item.get("name") == name:
                item["state"] = state

    def public_status(self) -> list[dict[str, str]]:
        for index in self._disabled:
            self._set_state(self.providers[index].name, "disabled_after_auth_error")
        rows = [dict(item) for item in self.statuses]
        known = {item.get("name") for item in rows}
        for index, provider in enumerate(self.providers):
            if provider.name not in known:
                rows.append({"name": provider.name, "model": provider.model, "base_url": provider.base_url, "state": "disabled_after_auth_error" if index in self._disabled else "ready"})
        return rows


_PROVIDER_DEFAULTS = {
    "openrouter": ("https://openrouter.ai/api/v1", "OPENROUTER_API_KEY", "qwen/qwen3.5-27b:free"),
    "groq": ("https://api.groq.com/openai/v1", "GROQ_API_KEY", "openai/gpt-oss-120b"),
    "cerebras": ("https://api.cerebras.ai/v1", "CEREBRAS_API_KEY", "llama-3.3-70b"),
    "gemini": ("https://generativelanguage.googleapis.com/v1beta/openai", "GEMINI_API_KEY", "gemini-2.5-flash"),
    "openai": ("https://api.openai.com/v1", "OPENAI_API_KEY", "gpt-4.1-mini"),
    "local": ("http://127.0.0.1:11434/v1", "", "qwen3:8b"),
}


def _parse_provider_entry(entry: str) -> tuple[str, str, str]:
    match = re.fullmatch(r"([^:,\s]+):(.+):(https?://.+)", entry.strip())
    if not match:
        raise ValueError(f"Invalid AGENTMESH_PROVIDERS entry: {entry.strip()!r}")
    return match.group(1).lower(), match.group(2), match.group(3).rstrip("/")


def build_provider_chain() -> FallbackProvider:
    raw = os.getenv("AGENTMESH_PROVIDERS", "").strip()
    timeout = float(os.getenv("AGENTMESH_MODEL_TIMEOUT", "120"))
    entries: list[tuple[str, str, str]] = []
    if raw:
        entries = [_parse_provider_entry(part) for part in raw.split(",") if part.strip()]
    else:
        # Prefer Groq automatically when its server-side key is present.
        # Explicit AGENTMESH_PROVIDERS always takes precedence.
        if os.getenv("GROQ_API_KEY"):
            name = "groq"
            base = os.getenv("AGENTMESH_BASE_URL", _PROVIDER_DEFAULTS["groq"][0]).rstrip("/")
            model = os.getenv("AGENTMESH_MODEL", _PROVIDER_DEFAULTS["groq"][2])
        else:
            base = os.getenv("AGENTMESH_BASE_URL", "https://api.openai.com/v1").rstrip("/")
            model = os.getenv("AGENTMESH_MODEL", "gpt-4.1-mini")
            name = next((key for key, (url, _, _) in _PROVIDER_DEFAULTS.items() if base == url), "openai" if "openai.com" in base else "custom")
        entries = [(name, model, base)]

    providers: list[OpenAICompatibleProvider] = []
    statuses: list[dict[str, str]] = []
    for name, model, supplied_url in entries:
        defaults = _PROVIDER_DEFAULTS.get(name)
        if not defaults and name != "custom":
            raise RuntimeError(f"Unsupported model provider: {name}")
        base_url, usual_key, default_model = defaults or (supplied_url, "AGENTMESH_API_KEY", model)
        base_url = supplied_url or base_url
        key = os.getenv(f"AGENTMESH_API_KEY_{name.upper()}") or (os.getenv(usual_key) if usual_key else None)
        if name in {"custom", "openai"}:
            key = key or os.getenv("AGENTMESH_API_KEY") or os.getenv("OPENAI_API_KEY")
        if name != "local" and not key:
            statuses.append({"name": name, "model": model or default_model, "base_url": base_url, "state": "skipped_no_key"})
            continue
        providers.append(OpenAICompatibleProvider(model or default_model, base_url, key, timeout, require_key=name != "local", name=name))
        statuses.append({"name": name, "model": model or default_model, "base_url": base_url, "state": "ready"})
    if not providers:
        raise RuntimeError("No model providers are configured with usable API keys. Set AGENTMESH_API_KEY_GROQ or another provider key.")
    return FallbackProvider(providers, statuses)


class LocalOpenAIProvider(OpenAICompatibleProvider):
    """Local OpenAI-compatible inference, e.g. Ollama, vLLM or llama.cpp."""
    def __init__(self, model: str | None = None, base_url: str | None = None, timeout: float = 120.0) -> None:
        super().__init__(model or os.getenv("AGENTMESH_MODEL", "qwen3:8b"), base_url or os.getenv("AGENTMESH_BASE_URL", "http://127.0.0.1:11434/v1"), api_key=os.getenv("AGENTMESH_API_KEY"), timeout=timeout, require_key=False, name="local")


class ScriptedProvider:
    """Deterministic provider useful for tests, examples, and offline development."""
    def __init__(self, responses: list[ChatResponse | Exception]) -> None:
        self.responses = list(responses)
        self.calls = 0
        self.name, self.model, self.base_url = "scripted", "test", "test"

    def complete(self, messages: list[dict[str, Any]], tools: list[dict[str, Any]]) -> ChatResponse:
        if self.calls >= len(self.responses):
            raise RuntimeError("scripted provider exhausted")
        response = self.responses[self.calls]
        self.calls += 1
        if isinstance(response, Exception):
            raise response
        return response
