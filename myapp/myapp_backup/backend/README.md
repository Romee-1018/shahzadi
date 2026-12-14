# SkinAI Detect Python API

FastAPI backend with persistent SQLite accounts and scan history. Accounts use Argon2 password hashes; login returns a JWT. Scan endpoints only return records owned by the signed-in user. Uploaded images are processed in memory and are not saved to disk.

The account, authentication, and scan-history APIs are functional. To enable image analysis, add `app/services/model.py` with a `predict_image(image_bytes: bytes, content_type: str)` function. It may be synchronous or asynchronous and must return a mapping with `diagnosis` (string), `risk` (`Low`, `Medium`, or `High`), and `confidence` (number from 0 to 100). Until that module exists, scan uploads return HTTP 503 instead of a fabricated result. Model failures return HTTP 502. The API supplies `mode` and a medical disclaimer in its stable scan response.

## Windows setup

```powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API docs: `http://localhost:8000/docs`; health check: `http://localhost:8000/api/v1/health`.

Set a long random `JWT_SECRET_KEY` in `.env` before use beyond local development. SQLite data is stored in `backend/data/skinai.db` and is ignored by Git.

Password reset emails require SMTP settings in `backend/.env`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_SENDER`, and `SMTP_USE_TLS`. For Gmail, use an App Password rather than your account password. Never commit `.env` or share SMTP credentials. If SMTP is not configured, the forgot-password endpoint returns HTTP 503.

Google sign-in requires the OAuth client IDs for each enabled platform. For web, create a Web application OAuth client in Google Cloud, add the local frontend origin (for example, `http://localhost:8082`), and register the redirect URI used by Expo AuthSession. Set its client ID as `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` in the project-root `.env.local`. Set the same ID in `GOOGLE_CLIENT_IDS` in `backend/.env`. Client IDs are public identifiers; do not put a client secret in the app. The backend verifies the Google ID token and uses its verified email as the unique account key. A matching email signs into the existing account; another verified email creates a separate account.

For Android/iOS, create separate platform OAuth clients, set `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` and/or `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` in the project-root `.env.local`, and include those IDs in the backend `GOOGLE_CLIENT_IDS` list. Native Google sign-in needs the app's registered package/bundle IDs and a development build; Expo Go does not include the required native Google sign-in SDK.

## Expo Go phone setup

Set `EXPO_PUBLIC_API_URL` in the project root `.env` to the computer's current Wi-Fi IP, for example:

```text
EXPO_PUBLIC_API_URL=http://192.168.1.104:8000/api/v1
```

Phone and computer must be on the same reachable Wi-Fi. Allow Python through Windows Firewall on the private network if prompted. Restart Expo after changing `.env`.

## API

- `POST /api/v1/auth/signup` create account (`name`, `email`, `password`, optional `doctor_id`).
- `POST /api/v1/auth/login` login with `identifier`, `identifier_type` (`email` or `doctor_id`), and `password`. Email mode validates the identifier as an email address.
- `POST /api/v1/auth/google` sign in with a Google `id_token`; verified matching emails reuse the existing account.
- `POST /api/v1/auth/forgot-password` request a 6-digit email reset code (`email`). The response does not reveal whether the account exists.
- `POST /api/v1/auth/reset-password` reset using `email`, `code`, and `new_password`. Codes expire after 10 minutes, are single-use, and allow at most 5 failed attempts.
- `GET /api/v1/auth/me` current account.
- `GET /api/v1/health` server status.
- `POST /api/v1/scans` analyze one multipart `image` (maximum 10 MB).
- `GET /api/v1/scans` current user's scan history.
- `GET /api/v1/scans/{scan_id}` fetch a scan owned by the current user.
- `DELETE /api/v1/scans/{scan_id}` delete one owned scan.
- `DELETE /api/v1/scans` clear the current user's scan history.

All account and scan endpoints except signup, login, and health require `Authorization: Bearer <access_token>`.
