import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import verify_password
from app.database import Base, get_db
from app.models import PasswordResetToken, User
from app.main import app


engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base.metadata.create_all(bind=engine)


def override_get_db():
    database = TestSession()
    try:
        yield database
    finally:
        database.close()


app.dependency_overrides[get_db] = override_get_db


def setup_function():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def create_user(client: TestClient, email: str, doctor_id: str) -> tuple[str, str]:
    signup = client.post("/api/v1/auth/signup", json={
        "name": "Demo User",
        "email": email,
        "doctor_id": doctor_id,
        "password": "secure-password-123",
    })
    assert signup.status_code == 201
    login = client.post("/api/v1/auth/login", json={
        "identifier": email,
        "password": "secure-password-123",
    })
    assert login.status_code == 200
    return login.json()["access_token"], str(signup.json()["id"])


def test_signup_login_and_duplicate_email():
    with TestClient(app) as client:
        token, user_id = create_user(client, "one@example.com", "doc-001")
        assert user_id
        with TestSession() as database:
            user = database.query(User).filter_by(email="one@example.com").one()
            assert user.password_hash != "secure-password-123"
            assert user.password_hash.startswith("$argon2id$")
            assert verify_password("secure-password-123", user.password_hash)
        assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200
        wrong_password = client.post("/api/v1/auth/login", json={
            "identifier": "one@example.com",
            "password": "wrong-password",
        })
        assert wrong_password.status_code == 401
        duplicate = client.post("/api/v1/auth/signup", json={
            "name": "Other User",
            "email": "one@example.com",
            "password": "secure-password-456",
        })
        assert duplicate.status_code == 409
        assert duplicate.json()["detail"] == "Email already registered. Please login instead."


def test_signup_validates_email_and_password():
    with TestClient(app) as client:
        invalid_email = client.post("/api/v1/auth/signup", json={
            "name": "Demo User",
            "email": "not-an-email",
            "password": "secure-password-123",
        })
        short_password = client.post("/api/v1/auth/signup", json={
            "name": "Demo User",
            "email": "valid@example.com",
            "password": "short",
        })
        assert invalid_email.status_code == 422
        assert short_password.status_code == 422


@pytest.mark.parametrize("email", [
    "gmailcom",
    "gmail.com",
    "user@gmail",
    "user@gmailcom",
    "user@gmail,com",
    "@gmail.com",
    "user name@gmail.com",
])
def test_signup_login_and_forgot_password_reject_invalid_email(email):
    with TestClient(app) as client:
        signup = client.post("/api/v1/auth/signup", json={
            "name": "Demo User",
            "email": email,
            "password": "secure-password-123",
        })
        login = client.post("/api/v1/auth/login", json={
            "identifier": email,
            "identifier_type": "email",
            "password": "secure-password-123",
        })
        forgot_password = client.post("/api/v1/auth/forgot-password", json={"email": email})

        assert signup.status_code == 422
        assert login.status_code == 422
        assert forgot_password.status_code == 422
        for response in (signup, login, forgot_password):
            assert any("Please enter a valid email address." in error["msg"] for error in response.json()["detail"])


@pytest.mark.parametrize("email", ["user@gmail.com", "user.name@gmail.com"])
def test_signup_and_login_accept_valid_email_formats(email):
    with TestClient(app) as client:
        signup = client.post("/api/v1/auth/signup", json={
            "name": "Demo User",
            "email": email,
            "password": "secure-password-123",
        })
        login = client.post("/api/v1/auth/login", json={
            "identifier": email,
            "identifier_type": "email",
            "password": "secure-password-123",
        })
        assert signup.status_code == 201
        assert login.status_code == 200


def test_login_keeps_doctor_id_mode():
    with TestClient(app) as client:
        create_user(client, "doctor@example.com", "doctor-123")
        response = client.post("/api/v1/auth/login", json={
            "identifier": "doctor-123",
            "identifier_type": "doctor_id",
            "password": "secure-password-123",
        })
        assert response.status_code == 200


def test_google_login_reuses_account_by_email_and_creates_new_email(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "google_client_ids", "test-web-client-id")
    claims = {
        "sub": "google-sub-1",
        "email": "one@example.com",
        "email_verified": True,
        "name": "Google User",
    }
    monkeypatch.setattr("app.routers.auth.verify_google_id_token", lambda _token: claims.copy())

    with TestClient(app) as client:
        _, existing_id = create_user(client, "one@example.com", "doc-google-1")

        existing = client.post("/api/v1/auth/google", json={"id_token": "valid-token"})
        assert existing.status_code == 200
        assert str(existing.json()["user"]["id"]) == existing_id

        claims.update({
            "sub": "google-sub-2",
            "email": "two@example.com",
            "name": "Another Google User",
        })
        new_account = client.post("/api/v1/auth/google", json={"id_token": "another-valid-token"})
        assert new_account.status_code == 200
        assert new_account.json()["user"]["email"] == "two@example.com"
        assert str(new_account.json()["user"]["id"]) != existing_id
        with TestSession() as database:
            assert database.query(User).count() == 2

        claims.update({
            "sub": "google-sub-3",
            "email": "unverified@example.com",
            "email_verified": False,
        })
        unverified = client.post("/api/v1/auth/google", json={"id_token": "unverified-token"})
        assert unverified.status_code == 401
        with TestSession() as database:
            assert database.query(User).count() == 2


def test_google_login_requires_client_id_configuration(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "google_client_ids", "")
    with TestClient(app) as client:
        response = client.post("/api/v1/auth/google", json={"id_token": "valid-token"})
        assert response.status_code == 503


def test_password_reset_code_updates_password_and_is_single_use(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "smtp_host", "smtp.test")
    monkeypatch.setattr(settings, "smtp_username", "smtp-user")
    monkeypatch.setattr(settings, "smtp_password", "smtp-password")
    monkeypatch.setattr(settings, "smtp_sender", "no-reply@example.com")
    sent_codes = []
    monkeypatch.setattr(
        "app.routers.auth.send_password_reset_code",
        lambda email, code: sent_codes.append((email, code)),
    )

    with TestClient(app) as client:
        create_user(client, "reset@example.com", "doc-reset")
        known_email = client.post("/api/v1/auth/forgot-password", json={"email": "reset@example.com"})
        unknown_email = client.post("/api/v1/auth/forgot-password", json={"email": "unknown@example.com"})

        assert known_email.status_code == 202
        assert known_email.json()["message"] == "A reset code has been sent to your email."
        assert unknown_email.status_code == 404
        assert unknown_email.json()["detail"] == "No account was found with this email. Please enter the email you used during signup."
        assert len(sent_codes) == 1
        sent_email, code = sent_codes[0]
        assert sent_email == "reset@example.com"
        assert len(code) == 6 and code.isdigit()
        with TestSession() as database:
            assert database.query(PasswordResetToken).count() == 1

        reset = client.post("/api/v1/auth/reset-password", json={
            "email": sent_email,
            "code": code,
            "new_password": "new-secure-password-789",
        })
        assert reset.status_code == 200
        assert client.post("/api/v1/auth/login", json={
            "identifier": sent_email,
            "password": "secure-password-123",
        }).status_code == 401
        assert client.post("/api/v1/auth/login", json={
            "identifier": sent_email,
            "password": "new-secure-password-789",
        }).status_code == 200
        assert client.post("/api/v1/auth/reset-password", json={
            "email": sent_email,
            "code": code,
            "new_password": "another-secure-password",
        }).status_code == 400


def test_forgot_password_requires_smtp_configuration(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "smtp_host", None)
    monkeypatch.setattr(settings, "smtp_username", None)
    monkeypatch.setattr(settings, "smtp_password", None)
    monkeypatch.setattr(settings, "smtp_sender", None)
    with TestClient(app) as client:
        create_user(client, "smtp@example.com", "doc-smtp")
        response = client.post("/api/v1/auth/forgot-password", json={"email": "user@example.com"})
        assert response.status_code == 404
        configured_account = client.post("/api/v1/auth/forgot-password", json={"email": "smtp@example.com"})
        assert configured_account.status_code == 503


def test_scan_requires_auth_and_history_is_user_scoped(monkeypatch):
    async def mock_analyze_image(_image_bytes: bytes, _content_type: str) -> dict:
        return {
            "diagnosis": "Test result",
            "risk": "Low",
            "confidence": 91.0,
            "mode": "model",
            "disclaimer": "Test disclaimer",
        }

    monkeypatch.setattr("app.routers.scans.analyze_image", mock_analyze_image)
    with TestClient(app) as client:
        first_token, _ = create_user(client, "one@example.com", "doc-001")
        second_token, _ = create_user(client, "two@example.com", "doc-002")
        unauthenticated = client.post(
            "/api/v1/scans",
            files={"image": ("spot.jpg", b"fake-image", "image/jpeg")},
        )
        assert unauthenticated.status_code == 401

        created = client.post(
            "/api/v1/scans",
            headers={"Authorization": f"Bearer {first_token}"},
            files={"image": ("spot.jpg", b"fake-image", "image/jpeg")},
        )
        assert created.status_code == 201
        scan_id = created.json()["id"]
        assert created.json()["mode"] == "model"

        first_history = client.get("/api/v1/scans", headers={"Authorization": f"Bearer {first_token}"})
        second_history = client.get("/api/v1/scans", headers={"Authorization": f"Bearer {second_token}"})
        assert len(first_history.json()) == 1
        assert second_history.json() == []

        hidden_scan = client.get(
            f"/api/v1/scans/{scan_id}",
            headers={"Authorization": f"Bearer {second_token}"},
        )
        assert hidden_scan.status_code == 404


def test_scan_returns_service_unavailable_when_model_is_missing():
    with TestClient(app) as client:
        token, _ = create_user(client, "model@example.com", "doc-model")
        response = client.post(
            "/api/v1/scans",
            headers={"Authorization": f"Bearer {token}"},
            files={"image": ("spot.jpg", b"fake-image", "image/jpeg")},
        )
        assert response.status_code == 503
        assert response.json()["detail"] == "The image analysis model or its dependencies are not installed."
        assert client.get("/api/v1/health").json()["model_available"] is False
