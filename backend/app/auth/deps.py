"""Authentication dependencies for FastAPI application.

Handles JWT creation/verification using python-jose and password hashing
using passlib[bcrypt]. Provides a `get_current_user` dependency that
extracts the token from the Authorization header.
"""

import time
from typing import Optional

from fastapi import Request, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt as jose_jwt
from passlib.context import CryptContext

from backend.app.core.config import get_jwt_secret, get_jwt_algorithm, get_access_token_expire_minutes

# OAuth2 password bearer to extract token from Authorization header
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# passlib bcrypt context for password hashing/verification
# Use use_standalone_security=False for stricter, timing-safe comparison
bcrypt_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def create_access_token(
    subject: int | str,
    expires_minutes: Optional[int] = None,
    role: str = "staff",
) -> str:
    """Create a JWT access token.

    Args:
        subject: The token subject (typically user ID).
        expires_minutes: Token expiry in minutes. Uses settings default if None.
        role: Authorization role embedded as the ``role`` claim. One of
            ``owner``, ``accountant`` or ``staff``; see ``auth.rbac``.

    Returns:
        Encoded JWT string.
    """
    if expires_minutes is None:
        expires_minutes = get_access_token_expire_minutes()

    issued_at = int(time.time())
    expires_at = issued_at + (expires_minutes * 60)

    to_encode = {
        "sub": str(subject),
        "iat": issued_at,
        "exp": expires_at,
        "role": role,
    }

    # python-jose 3.5 renamed the first parameter to ``claims``; pass both
    # arguments positionally so this works on 3.3+ and 3.5.
    encoded = jose_jwt.encode(
        to_encode,
        get_jwt_secret(),
        algorithm=get_jwt_algorithm(),
    )

    return encoded


def verify_token(
    token: str,
    expected_subject: Optional[str] = None,
) -> dict:
    """Verify a JWT token and return its payload.

    Args:
        token: The JWT token string.
        expected_subject: Optional expected subject to match against.

    Returns:
        Decoded token payload dictionary.

    Raises:
        HTTPException: If the token is invalid or expired.
    """
    try:
        payload = jose_jwt.decode(
            token,
            get_jwt_secret(),
            algorithms=[get_jwt_algorithm()],
        )
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        ) from exc

    # Optionally verify subject
    if expected_subject and payload.get("sub") != expected_subject:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token subject mismatch",
        )

    return payload


def verify_password(
    plain_password: str,
    hashed_password: str,
) -> bool:
    """Verify a plain password against a hash.

    Uses passlib bcrypt with explicit timing-safe comparison to prevent
    timing attacks.

    Args:
        plain_password: The plaintext password to check.
        hashed_password: The stored bcrypt hash.

    Returns:
        True if the password matches, False otherwise.
    """
    return bcrypt_context.verify(plain_password, hashed_password)


def get_password_hash(
    password: str,
) -> str:
    """Hash a password using bcrypt.

    Args:
        password: The plaintext password to hash.

    Returns:
        Bcrypt hash string.
    """
    return bcrypt_context.hash(password)


def get_current_user(
    request: Request,
) -> dict:
    """FastAPI dependency that extracts and verifies the JWT token.

    Extracts the token from the Authorization header and verifies it.
    Raises HTTPException 401 if the token is missing or invalid.

    Args:
        request: The FastAPI Request object.

    Returns:
        Decoded JWT payload dictionary containing user claims.

    Raises:
        HTTPException: If the Authorization header is missing or the
            token is invalid/expired.
    """
    authorization: Optional[str] = request.headers.get("Authorization")

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header",
        )

    token = authorization.split(" ", 1)[1].strip()

    payload = verify_token(token)

    return payload