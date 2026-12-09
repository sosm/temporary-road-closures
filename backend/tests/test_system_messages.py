from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.engine import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_current_user
from app.core.database import get_db
from app.main import app
from app.models.system_message import SystemMessage


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    SystemMessage.__table__.create(engine)
    session = sessionmaker(bind=engine)()
    app.dependency_overrides[get_db] = lambda: session
    yield session
    app.dependency_overrides.clear()
    session.close()
    engine.dispose()


@pytest.mark.asyncio
async def test_messages_lifecycle_and_expiry(db):
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(
        is_moderator=True
    )
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        base = "/api/v1/system-messages"
        future = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
        past = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
        active = await client.post(
            base, json={"type": "info", "message": " Hello ", "end_date": future}
        )
        expired = await client.post(
            base, json={"type": "operational", "message": "Old", "end_date": past}
        )
        assert active.status_code == expired.status_code == 201
        assert active.json()["message"] == "Hello"
        message_id = active.json()["id"]

        public = await client.get(base)
        assert public.headers["cache-control"] == "no-store"
        assert [m["id"] for m in public.json()] == [message_id]
        assert len((await client.get(base + "/manage")).json()) == 2
        response = await client.put(
            f"{base}/{message_id}",
            json={"type": "operational", "message": "Updated", "end_date": None},
        )
        assert response.status_code == 200
        assert (await client.get(base)).json()[0]["message"] == "Updated"
        assert (await client.delete(f"{base}/{message_id}")).status_code == 204
        assert (await client.get(base)).json() == []
        assert (await client.delete(f"{base}/{message_id}")).status_code == 404


@pytest.mark.asyncio
async def test_management_requires_moderator_and_valid_input(db):
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        base = "/api/v1/system-messages"
        payload = {"type": "info", "message": "Hello", "end_date": None}
        assert (await client.post(base, json=payload)).status_code == 401
        app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(
            is_moderator=False
        )
        assert (await client.get(base + "/manage")).status_code == 403
        assert (await client.post(base, json=payload)).status_code == 403
        assert (await client.put(base + "/1", json=payload)).status_code == 403
        assert (await client.delete(base + "/1")).status_code == 403
        app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(
            is_moderator=True
        )
        assert (
            await client.post(base, json={**payload, "message": "   "})
        ).status_code == 422
        assert (
            await client.post(base, json={**payload, "type": "unknown"})
        ).status_code == 422
        assert (
            await client.post(base, json={**payload, "end_date": "2027-01-01T10:00:00"})
        ).status_code == 422
