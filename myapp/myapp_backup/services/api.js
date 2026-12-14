import { Platform } from "react-native";

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || "http://192.168.1.104:8000/api/v1"
).replace(/\/$/, "");

async function request(path, { token, ...options } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch (_error) {
    throw new Error("Cannot reach the API. Make sure the Python backend is running and EXPO_PUBLIC_API_URL uses this computer's Wi-Fi IP.");
  }

  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (Array.isArray(payload.detail)) {
      const emailError = payload.detail.some((item) =>
        item.loc?.some((field) => field === "email" || field === "identifier"),
      );
      if (emailError) {
        const error = new Error("Please enter a valid email address.");
        error.status = response.status;
        throw error;
      }
      const error = new Error(payload.detail.map((item) => item.msg).join(" ") || `Request failed (${response.status}).`);
      error.status = response.status;
      throw error;
    }
    const error = new Error(payload.detail || payload.message || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

export function registerAccount({ name, email, doctorId, password }) {
  return request("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name, email, doctor_id: doctorId || null, password }),
  });
}

export function loginAccount(identifier, password, identifierType = "email") {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, identifier_type: identifierType, password }),
  });
}

export function loginWithGoogle(idToken) {
  return request("/auth/google", {
    method: "POST",
    body: JSON.stringify({ id_token: idToken }),
  });
}

export function requestPasswordReset(email) {
  return request("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(email, code, newPassword) {
  return request("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, code, new_password: newPassword }),
  });
}

export async function createScan(imageUri, token) {
  const formData = new FormData();
  if (Platform.OS === "web") {
    // Browsers need real file data; { uri, name, type } only works on native.
    const blob = await (await fetch(imageUri)).blob();
    formData.append("image", blob, blob.type === "image/png" ? "skin-image.png" : "skin-image.jpg");
  } else {
    const fileName = imageUri.split("/").pop() || "skin-image.jpg";
    const extension = fileName.split(".").pop()?.toLowerCase();
    formData.append("image", {
      uri: imageUri,
      name: fileName,
      type: extension === "png" ? "image/png" : "image/jpeg",
    });
  }

  return request("/scans", { method: "POST", body: formData, token });
}

export function fetchScans(token) {
  return request("/scans", { token });
}

export function deleteAllScans(token) {
  return request("/scans", { method: "DELETE", token });
}

export function fetchHealth() {
  return request("/health");
}
