from core.tenant import resolve_canonical_subdomain, resolve_tenant_record


def test_tenant_aliases_resolve_from_db(db_session):
    assert resolve_canonical_subdomain(db_session, "panchpokhari") == "panchpokhari"
    assert resolve_canonical_subdomain(db_session, "f07c2bcc-81ad-4e27-aeff-1a65f04e9f06") == "panchpokhari"
    assert resolve_canonical_subdomain(db_session, "gaushalamun") == "gaushala"
    assert resolve_canonical_subdomain(db_session, "c65f1379-25f3-4056-a04d-0374b0f6cf81") == "ramechhap"
    assert resolve_canonical_subdomain(db_session, "e4a22081-43e7-40ae-b081-dec13630100d") == "melamchi"
    rec = resolve_tenant_record(db_session, "khandadevi")
    assert rec is not None and rec.subdomain == "khadadevi"


def test_public_settings_db_isolation_and_hidden_aliases(client):
    for tid, expected_fragment in [
        ("panchpokhari", "पाँचपोखरी"),
        ("helambu", "हेलम्बु"),
        ("gaushala", "गौशाला"),
        ("ramechhap", "रामेछाप"),
    ]:
        res = client.get("/api/v1/settings/public", headers={"X-Tenant-Id": tid})
        assert res.status_code == 200
        body = res.json()
        assert expected_fragment in body.get("palika_name", "")
        assert "tenant_aliases" not in body
        assert client.get("/api/v1/settings/tenant_aliases", headers={"X-Tenant-Id": tid}).status_code == 404


def test_municipality_profile_db_and_no_cross_tenant_leak(client):
    pp = client.get("/api/v1/municipality/profile", headers={"X-Tenant-Id": "panchpokhari"})
    assert pp.status_code == 200
    pp_data = pp.json()
    assert pp_data["leadership"]["chiefOfficer"]["name"] == "अनिसा आचार्या"
    assert pp_data["leadership"]["spokesperson"]["name"] == "नारायण भट्टराई"

    hm = client.get("/api/v1/municipality/profile", headers={"X-Tenant-Id": "helambu"})
    assert hm.status_code == 200
    hm_data = hm.json()
    assert "हेलम्बु" in hm_data["nameNp"]
    assert hm_data["leadership"]["mayor"]["name"] == "प्रविष्ट गर्न बाँकी"

    missing = client.get("/api/v1/municipality/profile", headers={"X-Tenant-Id": "unknown-palika-999"})
    assert missing.status_code == 404


def test_dashboard_and_demographics_no_hardcoded_fallbacks(client):
    hm_dash = client.get("/api/v1/dashboard/stats", headers={"X-Tenant-Id": "helambu"}).json()
    assert "हेलम्बु" in hm_dash["palikaName"]
    assert hm_dash["literacyRate"] == 0.0

    empty_dash = client.get("/api/v1/dashboard/stats", headers={"X-Tenant-Id": "unknown-palika-999"}).json()
    assert empty_dash["totalPopulation"] == 0
    assert empty_dash["totalHouseholds"] == 0
    assert empty_dash["literacyRate"] == 0.0

    hm_demo = client.get("/api/v1/demographics/summary", headers={"X-Tenant-Id": "helambu"}).json()
    assert hm_demo["ageStructure"]["under15"] == 0
    assert hm_demo["housing"]["pipedWater"] == 0

    pp_demo = client.get("/api/v1/demographics/summary", headers={"X-Tenant-Id": "panchpokhari"}).json()
    assert pp_demo["population"]["total"] == 20540
    assert pp_demo["ageStructure"]["under15"] == 28


def test_tourism_social_inclusion_and_land_classification_db_backed(client):
    ts_pp = client.get("/api/v1/tourism/stats", headers={"X-Tenant-Id": "panchpokhari"}).json()
    assert ts_pp["totalDestinations"] == 5
    ts_ga = client.get("/api/v1/tourism/stats", headers={"X-Tenant-Id": "gaushala"}).json()
    assert ts_ga == {
        "totalDestinations": 0,
        "totalHotels": 0,
        "totalPackages": 0,
        "totalProducts": 0,
        "totalReservations": 0,
        "totalTourists": 0,
    }

    si_pp = client.get("/api/v1/social-inclusion", headers={"X-Tenant-Id": "panchpokhari"}).json()
    assert len(si_pp) == 15
    si_ga = client.get("/api/v1/social-inclusion/stats", headers={"X-Tenant-Id": "gaushala"}).json()
    assert si_ga["childProtectionCommittees"] == 0
    assert si_ga["totalTargetedBeneficiaries"] == 0

    lc_rm = client.get("/api/v1/gis/land-classification/summary", headers={"X-Tenant-Id": "ramechhap"}).json()
    assert len(lc_rm["zones"]) == 9
    lc_ga = client.get("/api/v1/gis/land-classification/summary", headers={"X-Tenant-Id": "gaushala"}).json()
    assert lc_ga["zones"] == [] and lc_ga["total_polygons"] == 0

    gdb = client.get("/api/v1/gis/land-classification/gdb-info", headers={"X-Tenant-Id": "panchpokhari"}).json()
    assert "OneDrive" not in str(gdb)
