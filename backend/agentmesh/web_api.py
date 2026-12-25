from __future__ import annotations

import hashlib
import hmac
import json
import os
import re
import secrets
import smtplib
import time
import uuid
from collections import deque
from threading import Lock
from typing import Any
from urllib.parse import urlencode
from urllib.request import Request as UrlRequest, urlopen
from email.message import EmailMessage

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from .memory import InMemoryMemory
from .policy import DenyAllPolicy
from .providers import (FallbackProvider, ProviderAuthError, ProviderError, ProviderRateLimited, ProviderTimeout, ProviderUnavailable, build_provider_chain)
from .runtime import Agent, AgentConfig
from .tools import ToolRegistry
from .billing import register_billing

APP_NAME = "AgentMesh API"
# Public accounts stay disabled until durable database-backed identity is deployed.
ACCOUNT_STORAGE_READY = False
ALLOWED_ORIGINS = [x.strip() for x in os.getenv("AGENTMESH_ALLOWED_ORIGINS", "https://hfltech.in,https://www.hfltech.in").split(",") if x.strip()]
MODEL = os.getenv("AGENTMESH_MODEL", "gpt-5.6-luna")
BASE_URL = os.getenv("AGENTMESH_BASE_URL", "https://api.openai.com/v1")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()
SYSTEM_PROMPT = os.getenv(
    "AGENTMESH_SYSTEM_PROMPT",
    "You are AgentMesh, the primary AI agent platform of HFL Tech. Be accurate, direct, useful and transparent about uncertainty. Do not claim to have performed actions or accessed information you did not actually access.",
)

app = FastAPI(title=APP_NAME, version="0.3.0", docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/")
def api_root() -> dict[str, Any]:
    return {"service": APP_NAME, "status": "ok", "version": "0.3.0", "docs": "disabled"}


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/v1/providers")
def providers_status() -> list[dict[str, str]]:
    if _provider_chain_instance is not None:
        return _provider_chain_instance.public_status()
    rows: list[dict[str, str]] = []
    raw = os.getenv("AGENTMESH_PROVIDERS", "").strip()
    if not raw:
        if os.getenv("GROQ_API_KEY"):
            raw = f"groq:{os.getenv('AGENTMESH_MODEL', 'openai/gpt-oss-120b')}:https://api.groq.com/openai/v1"
        else:
            raw = f"openai:{MODEL}:{BASE_URL}"
    usual_keys = {"groq": "GROQ_API_KEY", "openrouter": "OPENROUTER_API_KEY", "cerebras": "CEREBRAS_API_KEY", "gemini": "GEMINI_API_KEY", "openai": "OPENAI_API_KEY"}
    for entry in raw.split(","):
        match = re.fullmatch(r"([^:,\s]+):(.+):(https?://.+)", entry.strip())
        if not match:
            continue
        name, model, base_url = match.groups()
        key = os.getenv(f"AGENTMESH_API_KEY_{name.upper()}") or os.getenv(usual_keys.get(name, "AGENTMESH_API_KEY"), "") or (os.getenv("AGENTMESH_API_KEY", "") if name == "openai" else "")
        rows.append({"name": name, "model": model, "base_url": base_url.rstrip("/"), "state": "ready" if key or name == "local" else "skipped_no_key"})
    return rows


app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Session-ID", "Authorization"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response

_sessions: dict[str, InMemoryMemory] = {}
_sessions_lock = Lock()
_provider_chain_instance: FallbackProvider | None = None
_provider_chain_lock = Lock()
_rate: dict[str, deque[float]] = {}
_rate_lock = Lock()

# HFL account layer. Passwords are never stored in plaintext. This lightweight
# store is intentionally isolated from the volunteer database; production
# persistence should be connected through a managed identity database before
# opening public registration at scale.
_accounts: dict[str, dict[str, Any]] = {}
_account_sessions: dict[str, str] = {}
_accounts_lock = Lock()


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=12000)


class SignupRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class ResetRequest(BaseModel):
    email: str = Field(min_length=5, max_length=254)


class ContactRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=254)
    topic: str = Field(min_length=2, max_length=80)
    company: str = Field(default="", max_length=160)
    message: str = Field(min_length=5, max_length=6000)
    website: str = Field(default="", max_length=200)
    agree: bool = False

class GoogleCredentialRequest(BaseModel):
    credential: str = Field(min_length=20, max_length=20000)


def _require_account_storage() -> None:
    if not ACCOUNT_STORAGE_READY:
        raise HTTPException(status_code=503, detail="Public account access is not enabled while persistent storage is being configured. Please request early access through the HFL Tech contact page.")


def _check_rate_limit(client_id: str) -> None:
    limit = max(1, int(os.getenv("AGENTMESH_RATE_LIMIT", "20")))
    window = 60.0
    now = time.time()
    with _rate_lock:
        bucket = _rate.setdefault(client_id, deque())
        while bucket and now - bucket[0] > window:
            bucket.popleft()
        if len(bucket) >= limit:
            raise HTTPException(status_code=429, detail="Rate limit exceeded. Please try again shortly.")
        bucket.append(now)


def _memory(session_id: str) -> InMemoryMemory:
    with _sessions_lock:
        return _sessions.setdefault(session_id, InMemoryMemory())


def _get_provider_chain() -> FallbackProvider:
    global _provider_chain_instance
    with _provider_chain_lock:
        if _provider_chain_instance is None:
            _provider_chain_instance = build_provider_chain()
        return _provider_chain_instance


def _agent(session_id: str) -> Agent:
    try:
        provider = _get_provider_chain()
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from None
    return Agent(
        provider,
        ToolRegistry(),
        DenyAllPolicy(),
        memory=_memory(session_id),
        config=AgentConfig(system_prompt=SYSTEM_PROMPT, max_steps=8, timeout_seconds=120),
    )


def _normalize_email(email: str) -> str:
    value = email.strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
        raise HTTPException(status_code=400, detail="Enter a valid email address.")
    return value


def _hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 210_000)
    return salt.hex() + ":" + digest.hex()


def _verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, digest_hex = stored.split(":", 1)
        salt = bytes.fromhex(salt_hex)
        candidate = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 210_000).hex()
        return hmac.compare_digest(candidate, digest_hex)
    except (ValueError, TypeError):
        return False


def _new_account_session(email: str) -> str:
    token = secrets.token_urlsafe(32)
    with _accounts_lock:
        _account_sessions[token] = email
    return token


def _account_from_request(request: Request) -> dict[str, Any] | None:
    token = request.headers.get("Authorization", "")
    if token.lower().startswith("bearer "):
        token = token[7:].strip()
    if not token:
        return None
    with _accounts_lock:
        email = _account_sessions.get(token)
        return _accounts.get(email) if email else None


def _google_profile(credential: str) -> dict[str, Any]:
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured yet. Add the HFL Tech Google client ID in the production API settings.")
    try:
        req = UrlRequest(
            "https://oauth2.googleapis.com/tokeninfo?" + urlencode({"id_token": credential}),
            headers={"Accept": "application/json", "User-Agent": "HFL-Tech-AgentMesh/1.0"},
        )
        with urlopen(req, timeout=8) as response:
            data = json.loads(response.read().decode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Google could not verify this sign-in. Please try again.") from exc
    if data.get("aud") != GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=401, detail="This Google sign-in was issued for a different application.")
    if data.get("iss") not in {"accounts.google.com", "https://accounts.google.com"}:
        raise HTTPException(status_code=401, detail="Invalid Google identity issuer.")
    if data.get("email_verified") not in {"true", True}:
        raise HTTPException(status_code=401, detail="Your Google email address could not be verified.")
    try:
        if int(data.get("exp", "0")) <= int(time.time()):
            raise HTTPException(status_code=401, detail="This Google sign-in has expired. Please try again.")
    except (TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid Google identity token.")
    email = _normalize_email(str(data.get("email", "")))
    name = str(data.get("name") or data.get("given_name") or email.split("@", 1)[0]).strip()[:120]
    return {"email": email, "name": name, "google_sub": str(data.get("sub", "")), "picture": data.get("picture", "")}

@app.get("/auth/google/config")
def google_config() -> dict[str, Any]:
    return {"enabled": bool(GOOGLE_CLIENT_ID), "client_id": GOOGLE_CLIENT_ID if GOOGLE_CLIENT_ID else None}


@app.post("/auth/signup")
def signup(payload: SignupRequest, request: Request) -> dict[str, Any]:
    _require_account_storage()
    _check_rate_limit(request.client.host if request.client else "unknown")
    email = _normalize_email(payload.email)
    name = payload.name.strip()
    if len(name) < 2:
        raise HTTPException(status_code=400, detail="Enter your full name.")
    with _accounts_lock:
        if email in _accounts:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        _accounts[email] = {"email": email, "name": name[:120], "password_hash": _hash_password(payload.password), "created_at": int(time.time()), "auth_provider": "password"}
    token = _new_account_session(email)
    return {"token": token, "redirect": "account.html", "name": name, "email": email}


@app.post("/auth/login")
def login(payload: LoginRequest, request: Request) -> dict[str, Any]:
    _require_account_storage()
    _check_rate_limit(request.client.host if request.client else "unknown")
    email = _normalize_email(payload.email)
    with _accounts_lock:
        account = _accounts.get(email)
        stored = account.get("password_hash", "") if account else ""
    if not account or not _verify_password(payload.password, stored):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    token = _new_account_session(email)
    return {"token": token, "redirect": "account.html", "name": account.get("name", ""), "email": email}


@app.post("/auth/reset")
def reset_password(payload: ResetRequest, request: Request) -> dict[str, Any]:
    _require_account_storage()
    _check_rate_limit(request.client.host if request.client else "unknown")
    _normalize_email(payload.email)
    # Email delivery and secure, expiring reset tokens must be configured before
    # password resets can be activated. Always return a generic acknowledgement.
    return {"accepted": True, "message": "If an account exists, recovery instructions will be provided when email delivery is enabled."}


@app.get("/auth/me")
def auth_me(request: Request) -> dict[str, Any]:
    _require_account_storage()
    account = _account_from_request(request)
    if not account:
        return {"authenticated": False}
    return {"authenticated": True, "name": account.get("name", ""), "email": account.get("email", "")}


@app.post("/auth/logout")
def logout(request: Request) -> dict[str, Any]:
    _require_account_storage()
    token = request.headers.get("Authorization", "")
    if token.lower().startswith("bearer "):
        token = token[7:].strip()
    if token:
        with _accounts_lock:
            _account_sessions.pop(token, None)
    return {"ok": True}


@app.post("/auth/google/verify")
def google_verify(payload: GoogleCredentialRequest, request: Request) -> dict[str, Any]:
    _require_account_storage()
    _check_rate_limit(request.client.host if request.client else "unknown")
    profile = _google_profile(payload.credential)
    email = profile["email"]
    with _accounts_lock:
        account = _accounts.get(email)
        if account and account.get("google_sub") and account["google_sub"] != profile["google_sub"]:
            raise HTTPException(status_code=409, detail="This account is linked to a different Google identity.")
        if not account:
            account = {"email": email, "name": profile["name"], "created_at": int(time.time()), "auth_provider": "google"}
            _accounts[email] = account
        account["google_sub"] = profile["google_sub"]
    token = _new_account_session(email)
    return {"token": token, "redirect": "account.html", "name": profile["name"], "email": email}


@app.post("/contact")
def contact(payload: ContactRequest, request: Request) -> dict[str, Any]:
    _check_rate_limit(request.client.host if request.client else "unknown")
    if payload.website:
        return {"accepted": True}
    if not payload.agree:
        raise HTTPException(status_code=400, detail="Privacy and Terms consent is required.")
    email = _normalize_email(payload.email)
    to_email = os.getenv("CONTACT_TO_EMAIL", "hflfounder@gmail.com").strip()
    smtp_host = os.getenv("SMTP_HOST", "").strip()
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    from_email = os.getenv("SMTP_FROM_EMAIL", smtp_user or to_email).strip()
    if not smtp_host or not smtp_user or not smtp_password:
        raise HTTPException(status_code=503, detail="Contact delivery is not configured yet. Please email hflfounder@gmail.com directly.")
    msg = EmailMessage()
    msg["Subject"] = f"HFL Tech contact · {payload.topic}"
    msg["From"] = from_email
    msg["To"] = to_email
    msg["Reply-To"] = email
    msg.set_content(f"Name: {payload.name}\nEmail: {email}\nTopic: {payload.topic}\nCompany: {payload.company or '—'}\n\n{payload.message}")
    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)
    except Exception as exc:
        raise HTTPException(status_code=502, detail="The message could not be delivered right now. Please email contact@hfltech.in directly.") from exc
    return {"accepted": True}


@app.post("/v1/chat")
def chat(payload: ChatRequest, request: Request) -> dict[str, Any]:
    client_id = request.client.host if request.client else "unknown"
    _check_rate_limit(client_id)
    session_id = request.headers.get("X-Session-ID") or uuid.uuid4().hex
    try:
        result = _agent(session_id).run(payload.message)
    except ProviderAuthError:
        raise HTTPException(status_code=502, detail="The configured AI provider rejected its API key. Check the provider credentials in the backend environment.") from None
    except ProviderRateLimited:
        raise HTTPException(status_code=429, detail="The AI provider rate limit has been reached. Please retry shortly.") from None
    except ProviderTimeout:
        raise HTTPException(status_code=504, detail="The AI provider timed out. Please retry.") from None
    except ProviderUnavailable:
        raise HTTPException(status_code=503, detail="No configured AI provider is currently available.") from None
    except ProviderError:
        raise HTTPException(status_code=502, detail="The AI provider could not complete this request.") from None
    return {"session_id": session_id, "run_id": result.run_id, "content": result.content, "steps": result.steps}


@app.post("/v1/chat/stream")
def chat_stream(payload: ChatRequest, request: Request) -> StreamingResponse:
    client_id = request.client.host if request.client else "unknown"
    _check_rate_limit(client_id)
    session_id = request.headers.get("X-Session-ID") or uuid.uuid4().hex
    try:
        result = _agent(session_id).run(payload.message)
    except ProviderAuthError:
        raise HTTPException(status_code=502, detail="The configured AI provider rejected its API key.") from None
    except ProviderRateLimited:
        raise HTTPException(status_code=429, detail="The AI provider rate limit has been reached.") from None
    except ProviderTimeout:
        raise HTTPException(status_code=504, detail="The AI provider timed out.") from None
    except ProviderUnavailable:
        raise HTTPException(status_code=503, detail="No configured AI provider is currently available.") from None
    except ProviderError:
        raise HTTPException(status_code=502, detail="The AI provider could not complete this request.") from None

    def events():
        chunk_size = 48
        for i in range(0, len(result.content), chunk_size):
            chunk = result.content[i:i + chunk_size].replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n")
            yield f'data: {{"type":"delta","text":"{chunk}"}}\n\n'
        yield f'data: {{"type":"done","session_id":"{session_id}","run_id":"{result.run_id}"}}\n\n'

    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
\n\n# Billing routes remain gated until durable account storage is enabled.\nregister_billing(app, _account_from_request, ACCOUNT_STORAGE_READY)\n