import pytest
from httpx import ASGITransport, AsyncClient
from unittest.mock import patch

from app.main import app


@pytest.mark.asyncio
async def test_basic_health_exposes_max_bbox_area():
    with (
        patch("app.core.database.db_manager.health_check", return_value=True),
        patch("app.main.settings.MAX_BBOX_AREA", 17.5),
    ):
        transport = ASGITransport(app=app)
        async with AsyncClient(
            transport=transport,
            base_url="http://test",
        ) as client:
            response = await client.get("/health")

    assert response.status_code == 200
    assert response.json()["max_bbox_area"] == 17.5
