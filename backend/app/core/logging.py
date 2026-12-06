import json
import logging
import re
from datetime import datetime, timezone
from typing import Any, Dict

SENSITIVE_KEYS = {
    "password",
    "hashed_password",
    "token",
    "access_token",
    "refresh_token",
    "secret",
    "api_key",
    "authorization",
    "cookie",
    "csrf",
    "email",
    "ip_address",
}

EMAIL_RE = re.compile(r"([a-zA-Z0-9_.+-])[a-zA-Z0-9_.+-]*@([a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)")
BEARER_RE = re.compile(r"(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE)


def mask_email(email: str) -> str:
    if "@" not in email:
        return "***"
    local, domain = email.split("@", 1)
    prefix = local[0] if local else "*"
    return f"{prefix}***@{domain}"


def mask_ip(ip: str) -> str:
    if "." in ip:
        parts = ip.split(".")
        if len(parts) == 4:
            return f"{parts[0]}.{parts[1]}.***.***"
    if ":" in ip:
        parts = ip.split(":")
        return f"{parts[0]}:{parts[1]}:****"
    return "***"


def redact_value(key: str, value: Any) -> Any:
    lowered = key.lower()
    if any(s in lowered for s in ("password", "token", "secret", "authorization", "cookie", "api_key")):
        return "[REDACTED]"
    if "email" in lowered and isinstance(value, str):
        return mask_email(value)
    if "ip" in lowered and isinstance(value, str) and ("." in value or ":" in value):
        return mask_ip(value)
    return value


def sanitize_log_dict(data: Dict[str, Any]) -> Dict[str, Any]:
    cleaned: Dict[str, Any] = {}
    for k, v in data.items():
        if isinstance(v, dict):
            cleaned[k] = sanitize_log_dict(v)
        elif isinstance(v, list):
            cleaned[k] = [sanitize_log_dict(item) if isinstance(item, dict) else redact_value(k, item) for item in v]
        else:
            cleaned[k] = redact_value(k, v)
    return cleaned


def scrub_text(text: str) -> str:
    text = BEARER_RE.sub(r"\1[REDACTED]", text)
    text = EMAIL_RE.sub(r"\1***@\2", text)
    return text


class JsonLogFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload: Dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": scrub_text(record.getMessage()),
        }
        if hasattr(record, "extra_data") and isinstance(record.extra_data, dict):
            payload["context"] = sanitize_log_dict(record.extra_data)
        if record.exc_info and record.levelno >= logging.ERROR:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str)


def configure_logging(level: str = "INFO") -> None:
    root = logging.getLogger()
    root.setLevel(getattr(logging, level.upper(), logging.INFO))
    handler = logging.StreamHandler()
    handler.setFormatter(JsonLogFormatter())
    root.handlers.clear()
    root.addHandler(handler)
    for noisy in ("uvicorn.access", "sqlalchemy.engine"):
        logging.getLogger(noisy).setLevel(logging.WARNING)


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)
