from google.auth.transport.requests import Request
from google.oauth2 import id_token

from app.core.config import settings


def verify_google_id_token(token: str) -> dict:
    for client_id in settings.allowed_google_client_ids:
        try:
            return id_token.verify_oauth2_token(token, Request(), audience=client_id)
        except ValueError:
            continue
    raise ValueError("Google ID token is invalid or has an untrusted audience.")