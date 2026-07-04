"""
Password hashing and verification.
Uses passlib with a fallback to avoid bcrypt version conflicts.
"""

import hashlib
import hmac
import os
import base64


def hash_password(password: str) -> str:
    """Hash a plain-text password using PBKDF2."""
    salt = os.urandom(32)
    key = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        iterations=260000
    )
    salt_b64 = base64.b64encode(salt).decode("utf-8")
    key_b64 = base64.b64encode(key).decode("utf-8")
    return f"pbkdf2:sha256:260000:{salt_b64}:{key_b64}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against a stored hash."""
    try:
        parts = hashed_password.split(":")
        if len(parts) != 5 or parts[0] != "pbkdf2":
            return False
        _, algorithm, iterations, salt_b64, key_b64 = parts
        salt = base64.b64decode(salt_b64)
        stored_key = base64.b64decode(key_b64)
        new_key = hashlib.pbkdf2_hmac(
            algorithm,
            plain_password.encode("utf-8"),
            salt,
            iterations=int(iterations)
        )
        return hmac.compare_digest(stored_key, new_key)
    except Exception:
        return False