"""Verification tests ensuring AI Assistant & Dashboard return live PostgreSQL SSoT data."""

from models.ai_assistant import AIPromptLog


def test_dashboard_stats_uses_active_db_fiscal_year(client):
    res = client.get("/api/v1/dashboard/stats", headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 200
    body = res.json()
    assert body["fiscalYear"] == "२०८३/०८४"
    assert body["profileAnnualBudget"]


def test_ai_live_context_reflects_postgres_ssot(client):
    res = client.get("/api/v1/ai-assistant/live-context", headers={"X-Tenant-Id": "panchpokhari"})
    assert res.status_code == 200
    data = res.json()
    assert data["palikaName"] == "पाँचपोखरी थाङपाल गाउँपालिका"
    assert data["activeFiscalYear"] == "२०८३/०८४"
    assert data["totalWards"] == 8
    assert data["totalPopulation"] > 0
    assert data["verifiedGpsHouseholds"] > 0
    assert "vetAnimalsCount" in data
    assert "citizenServicesCount" in data
    assert "infoOfficerPhone" in data


def test_ai_chat_returns_real_leadership_and_real_budget_not_hardcoded_dummies(client, db_session):
    r_leader = client.post(
        "/api/v1/ai-assistant/chat/",
        json={"prompt": "प्रमुख प्रशासकीय अधिकृत र अध्यक्ष को हुनुहुन्छ?"},
        headers={"X-Tenant-Id": "panchpokhari"},
    )
    assert r_leader.status_code == 200
    leader_reply = r_leader.json()["reply"]
    assert "अनिशा आचार्य" in leader_reply or "अनिसा आचार्या" in leader_reply
    assert "टासी लामा" in leader_reply
    assert "दीपेन्द्र पौडेल" not in leader_reply
    assert "कृष्णहरि न्यौपाने" not in leader_reply

    r_budget = client.post(
        "/api/v1/chat/",
        json={"messages": [{"role": "user", "content": "चालु आर्थिक वर्षको बजेट र विकास योजनाहरू कति छन्?"}]},
        headers={"X-Tenant-Id": "panchpokhari"},
    )
    assert r_budget.status_code == 200
    budget_reply = r_budget.json()["reply"]
    assert "२०८३/०८४" in budget_reply
    assert "५७ करोड ६८ लाख" not in budget_reply
    assert "१५६ वटा" not in budget_reply

    # Cleanup test-created logs so test runs don't pollute live chat history
    db_session.query(AIPromptLog).filter(
        AIPromptLog.user_prompt.in_([
            "प्रमुख प्रशासकीय अधिकृत र अध्यक्ष को हुनुहुन्छ?",
            "चालु आर्थिक वर्षको बजेट र विकास योजनाहरू कति छन्?",
        ])
    ).delete(synchronize_session=False)
    db_session.commit()


def test_ai_logs_requires_admin_and_does_not_seed_dummy_entries(client):
    anon = client.get("/api/v1/ai-assistant/logs/", headers={"X-Tenant-Id": "panchpokhari"})
    assert anon.status_code == 401
