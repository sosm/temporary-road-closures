import logging
from unittest.mock import MagicMock, patch

import pytest
from httpx import ASGITransport, AsyncClient

from app.api.closures import serialize_closure, serialize_closures
from app.core.database import get_db
from app.main import app


def closure_record(**overrides):
    record = {
        "id": 42, # haha LLM trying to be funny here
        "geometry": {
            "type": "LineString",
            "coordinates": [[8.54, 47.37], [8.55, 47.38]],
        },
        "description": "A sufficiently detailed road closure",
        "closure_type": "construction",
        "transport_mode": "all",
        "start_time": "2026-12-01T08:00:00Z",
        "end_time": "2026-12-01T18:00:00Z",
        "status": "active",
        "submitter_id": 7,
        "created_at": "2026-12-01T07:00:00Z",
        "updated_at": "2026-12-01T07:00:00Z",
        "is_valid": True,
    }
    record.update(overrides)
    return record


def test_serialize_closure_skips_invalid_record_and_logs_id(caplog):
    with caplog.at_level(logging.WARNING, logger="app.api.closures"):
        result = serialize_closure(closure_record(description="too short"))

    assert result is None
    assert "Skipping invalid closure record 42" in caplog.text


def test_serialize_closures_keeps_valid_records_and_skips_invalid(caplog):
    records = [
        closure_record(id=42),
        closure_record(id=43, description="too short"),
    ]

    with caplog.at_level(logging.WARNING, logger="app.api.closures"):
        result = serialize_closures(records)

    assert [closure.id for closure in result] == [42]
    assert "Skipping invalid closure record 43" in caplog.text


def test_serialize_closures_returns_empty_list_if_all_records_are_invalid():
    assert serialize_closures(
        [closure_record(description="too short")]
    ) == []


@pytest.mark.asyncio
async def test_query_endpoint_returns_valid_records_when_one_is_invalid():
    service = MagicMock()
    service.query_closures.return_value = ([], 2)
    service.get_closures_with_geometry.return_value = [
        closure_record(id=42),
        closure_record(id=43, description="too short"),
    ]

    app.dependency_overrides[get_db] = lambda: MagicMock()
    try:
        with patch("app.api.closures.ClosureService", return_value=service):
            transport = ASGITransport(app=app)
            async with AsyncClient(
                transport=transport,
                base_url="http://test",
            ) as client:
                response = await client.get("/api/v1/closures/")
    finally:
        app.dependency_overrides.pop(get_db, None)

    assert response.status_code == 200
    assert [item["id"] for item in response.json()["items"]] == [42]
