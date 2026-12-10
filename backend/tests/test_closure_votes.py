from types import SimpleNamespace

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.engine import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_current_active_user
from app.core.database import get_db
from app.main import app
from app.models.closure_vote import ClosureVote


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    # The real closures table needs PostGIS; votes only need the id/submitter.
    with engine.begin() as conn:
        conn.execute(
            text("CREATE TABLE closures (id INTEGER PRIMARY KEY, submitter_id INTEGER)")
        )
        conn.execute(text("INSERT INTO closures VALUES (1, 99)"))
    ClosureVote.__table__.create(engine)
    session = sessionmaker(bind=engine)()
    app.dependency_overrides[get_db] = lambda: session
    yield session
    app.dependency_overrides.clear()
    session.close()
    engine.dispose()


def as_user(user_id):
    app.dependency_overrides[get_current_active_user] = lambda: SimpleNamespace(
        id=user_id
    )


@pytest.mark.asyncio
async def test_one_vote_per_user_and_change_retract(db):
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        url = "/api/v1/closures/1/vote"

        as_user(1)
        assert (await client.put(url, json={"value": 1})).json()["upvotes"] == 1
        # Repeat vote does not double count
        assert (await client.put(url, json={"value": 1})).json()["upvotes"] == 1

        as_user(2)
        body = (await client.put(url, json={"value": -1})).json()
        assert (body["upvotes"], body["downvotes"], body["user_vote"]) == (1, 1, -1)

        # Changing a vote moves it between counts
        body = (await client.put(url, json={"value": 1})).json()
        assert (body["upvotes"], body["downvotes"]) == (2, 0)

        body = (await client.delete(url)).json()
        assert (body["upvotes"], body["downvotes"], body["user_vote"]) == (1, 0, None)


@pytest.mark.asyncio
async def test_vote_rejections(db):
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        as_user(1)
        assert (
            await client.put("/api/v1/closures/1/vote", json={"value": 0})
        ).status_code == 422
        assert (
            await client.put("/api/v1/closures/2/vote", json={"value": 1})
        ).status_code == 404
        as_user(99)  # submitter
        assert (
            await client.put("/api/v1/closures/1/vote", json={"value": 1})
        ).status_code == 400
