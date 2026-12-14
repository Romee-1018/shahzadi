import logging
import smtplib
import ssl
from email.message import EmailMessage

from app.core.config import settings


logger = logging.getLogger(__name__)


def send_password_reset_code(recipient: str, code: str) -> None:
    if not settings.smtp_configured:
        raise RuntimeError("SMTP is not configured.")

    message = EmailMessage()
    message["Subject"] = "Your SkinAI password reset code"
    message["From"] = settings.smtp_sender
    message["To"] = recipient
    message.set_content(
        f"Your password reset code is {code}. It expires in 10 minutes. "
        "If you did not request a reset, you can ignore this email."
    )

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            if settings.smtp_use_tls:
                server.starttls(context=ssl.create_default_context())
            if settings.smtp_username:
                server.login(settings.smtp_username, settings.smtp_password or "")
            server.send_message(message)
    except (OSError, smtplib.SMTPException):
        logger.exception("Could not send password reset email.")