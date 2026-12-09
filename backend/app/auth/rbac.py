"""Role-based access control for OpsPilot.

Roles travel in the JWT as the ``role`` claim, so authorization never needs a
database lookup and a token can only ever grant the role it was minted with.
The three roles are:

``owner``       may approve or reject proposals.
``accountant``  read/analysis access; cannot decide.
``staff``       read/analysis access; cannot decide.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from fastapi import Depends, HTTPException, status

from .deps import get_current_user

ROLE_CLAIM = "role"

#: Every role the authorization layer understands.
VALID_ROLES: frozenset[str] = frozenset({"owner", "accountant", "staff"})


def role_from_claims(claims: dict[str, Any]) -> str | None:
    """Return the normalized role claim, or ``None`` when absent/not a string."""
    value = claims.get(ROLE_CLAIM)
    if not isinstance(value, str):
        return None
    normalized = value.strip().lower()
    return normalized or None


def require_role(role: str) -> Callable[..., dict[str, Any]]:
    """Build a dependency that only lets a matching ``role`` claim through.

    Args:
        role: One of ``owner``, ``accountant`` or ``staff``.

    Returns:
        A FastAPI dependency that returns the verified JWT claims.

    Raises:
        ValueError: If ``role`` is not a known role, so a typo fails at import
            time instead of silently denying (or granting) the wrong access.
        HTTPException: 403 when the caller's token role does not match.
    """
    required = str(role).strip().lower()
    if required not in VALID_ROLES:
        raise ValueError(f"Unknown role {role!r}; expected one of {sorted(VALID_ROLES)}")

    def role_checker(
        user: dict[str, Any] = Depends(get_current_user),
    ) -> dict[str, Any]:
        """Return the JWT claims when the role matches, else raise 403."""
        granted = role_from_claims(user)
        if granted != required:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This action requires the '{required}' role",
            )
        return user

    return role_checker
