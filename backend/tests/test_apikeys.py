from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from httpx import ASGITransport, AsyncClient

from app.api.deps import get_current_user
from app.core.database import get_db
from app.main import app
from app.models.user import User


@pytest.mark.asyncio
async def test_key_issuance_requires_authentication_but_not_moderator():
    db = MagicMock()
    app.dependency_overrides[get_db] = lambda: db
    try:
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as client:
            path = "/api/v1/auth/regenerate-api-key"
            assert (await client.post(path)).status_code == 401
            user = SimpleNamespace(
                id=1, is_moderator=False, updated_at=datetime.now(timezone.utc)
            )
            app.dependency_overrides[get_current_user] = lambda: user
            with patch("app.api.auth.UserService") as service:
                service.assert_not_called()
                service.return_value.regenerate_api_key.return_value = "new-key"
                response = await client.post(path)
                assert response.status_code == 200
                assert response.json()["api_key"] == "new-key"
                service.return_value.regenerate_api_key.assert_called_once_with(1)
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_existing_key_retrieval_and_missing_key():
    user = SimpleNamespace(
        api_key="existing-key", created_at=datetime.now(timezone.utc)
    )
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as client:
            path = "/api/v1/users/me/api-key"
            response = await client.get(path)
            assert response.status_code == 200
            assert response.json()["api_key"] == "existing-key"
            user.api_key = None
            response = await client.get(path)
            assert response.status_code == 404
            assert response.json()["message"] == "No API key exists for this user"
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_existing_non_moderator_key_remains_valid():
    user = SimpleNamespace(
        api_key="existing-key",
        is_active=True,
        is_moderator=False,
        created_at=datetime.now(timezone.utc),
    )
    db = MagicMock()
    app.dependency_overrides[get_db] = lambda: db
    try:
        with patch.object(User, "get_by_api_key", return_value=user) as lookup:
            async with AsyncClient(
                transport=ASGITransport(app=app), base_url="http://test"
            ) as client:
                response = await client.get(
                    "/api/v1/users/me/api-key",
                    headers={"X-API-Key": "existing-key"},
                )
                assert response.status_code == 200
                assert response.json()["api_key"] == "existing-key"
                lookup.assert_called_once_with(db, "existing-key")
    finally:
        app.dependency_overrides.clear()


def test_new_users_receive_api_keys():
    assert User(username="test-user").api_key.startswith("osm_closures_")
