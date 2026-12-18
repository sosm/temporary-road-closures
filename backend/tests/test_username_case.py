from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.engine import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

from app.core.database import get_db
from app.main import app
from app.models.user import User
from app.schemas.user import OAuthUser
from app.services.user_service import UserService


@pytest.fixture
def db(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'users.db'}")
    with engine.connect() as connection:
        connection.connection.create_collation("C", lambda a, b: (a > b) - (a < b))
    User.__table__.create(engine)
    session = sessionmaker(bind=engine)()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.mark.asyncio
async def test_registration_login_and_case_insensitive_conflict(db):
    app.dependency_overrides[get_db] = lambda: db
    try:
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://test"
        ) as client:
            data = {
                "username": "MixedCase",
                "email": "first@example.com",
                "password": "Password123",
            }
            response = await client.post("/api/v1/auth/register", json=data)
            assert response.status_code == 201
            assert response.json()["username"] == "MixedCase"

            response = await client.post(
                "/api/v1/auth/login-json",
                json={"username": "MixedCase", "password": data["password"]},
            )
            assert response.status_code == 200
            assert response.json()["user"]["username"] == "MixedCase"

            response = await client.post(
                "/api/v1/auth/login-json",
                json={"username": "mixedcase", "password": data["password"]},
            )
            assert response.status_code == 401

            data.update(username="mIXEDcASE", email="second@example.com")
            response = await client.post("/api/v1/auth/register", json=data)
            assert response.status_code == 409
            assert "Username" in response.json()["message"]
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_registration_race_returns_conflict(db):
    db.add(User(username="Existing", email="first@example.com"))
    db.commit()
    lookup = User.get_by_username_case_insensitive
    app.dependency_overrides[get_db] = lambda: db
    try:
        with patch.object(
            User,
            "get_by_username_case_insensitive",
            side_effect=[None, lookup(db, "existing")],
        ):
            async with AsyncClient(
                transport=ASGITransport(app=app), base_url="http://test"
            ) as client:
                response = await client.post(
                    "/api/v1/auth/register",
                    json={
                        "username": "existing",
                        "email": "second@example.com",
                        "password": "Password123",
                    },
                )
        assert response.status_code == 409
        assert "Username" in response.json()["message"]
    finally:
        app.dependency_overrides.clear()


def test_unique_index_enforces_case_insensitive_names(db):
    db.add(User(username="Existing", email="first@example.com"))
    db.commit()
    db.add(User(username="existing", email="second@example.com"))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_oauth_username_avoids_existing_name_ignoring_case(db):
    db.add(User(username="MixedCase", email="first@example.com"))
    db.commit()
    oauth_user = OAuthUser(provider="osm", provider_id="123", username="mixedcase")
    assert UserService(db)._generate_unique_username(oauth_user) == "mixedcase_1"


def test_oauth_retries_a_username_index_race():
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = None
    error = Exception("duplicate username")
    error.diag = SimpleNamespace(constraint_name="uq_users_username_lower")
    db.commit.side_effect = [IntegrityError("INSERT", {}, error), None]
    service = UserService(db)
    oauth_user = OAuthUser(provider="osm", provider_id="123", username="MixedCase")

    with patch.object(
        service, "_generate_unique_username", side_effect=["mixedcase", "mixedcase_1"]
    ):
        user = service.create_or_get_oauth_user(oauth_user)

    assert user.username == "mixedcase_1"
    assert db.rollback.call_count == 1
    assert db.commit.call_count == 2


def test_oauth_does_not_retry_other_integrity_errors():
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = None
    error = Exception("duplicate email")
    error.diag = SimpleNamespace(constraint_name="ix_users_email")
    db.commit.side_effect = IntegrityError("INSERT", {}, error)
    service = UserService(db)
    oauth_user = OAuthUser(provider="osm", provider_id="123", username="MixedCase")

    with patch.object(service, "_generate_unique_username", return_value="mixedcase"):
        with pytest.raises(IntegrityError):
            service.create_or_get_oauth_user(oauth_user)
    assert db.commit.call_count == 1
