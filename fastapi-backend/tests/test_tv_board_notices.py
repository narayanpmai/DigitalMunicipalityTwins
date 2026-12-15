"""Tests for Public Notices Schedule Metadata & /tv-board Signage Endpoint."""
import os
import sys
import uuid

from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from api.routers.public_notices import _pack_gallery_and_schedule, _serialize_cms_item
from main import app
from models.public_notice import PublicNoticeNews

client = TestClient(app)


def test_schedule_meta_packing_and_serialization():
    packed = _pack_gallery_and_schedule(
        ["/uploads/portal_docs/sample.jpg"],
        {
            "eventDateBs": "२०८३-०९-०५",
            "startTime": "बिहान १०:३० बजे",
            "endTime": "दिउँसो ०२:०० बजे",
            "venue": "गाउँपालिका सभाहल",
            "organizer": "स्वास्थ्य शाखा",
            "showOnTv": True,
        },
    )
    row = PublicNoticeNews(
        id=str(uuid.uuid4()),
        tenant_id="panchpokhari",
        category="event",
        title="निःशुल्क स्वास्थ्य शिविर तथा जनचेतना कार्यक्रम",
        summary="सबै नागरिकका लागि खुला",
        gallery_images_json=packed,
    )
    ser = _serialize_cms_item(row)
    assert ser["galleryImages"] == ["/uploads/portal_docs/sample.jpg"]
    assert ser["eventDateBs"] == "२०८३-०९-०५"
    assert ser["startTime"] == "बिहान १०:३० बजे"
    assert ser["endTime"] == "दिउँसो ०२:०० बजे"
    assert ser["venue"] == "गाउँपालिका सभाहल"
    assert ser["organizer"] == "स्वास्थ्य शाखा"
    assert ser["showOnTv"] is True


def test_public_tv_board_bundle_endpoint():
    res = client.get("/api/v1/public-notices/tv-board", headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 200
    body = res.json()
    for key in ("municipalityName", "schedules", "activities", "notices", "tickerItems", "charterHighlights", "charterTotal"):
        assert key in body
    assert isinstance(body["schedules"], list)
    assert isinstance(body["charterHighlights"], list)
    assert body["charterTotal"] > 0
