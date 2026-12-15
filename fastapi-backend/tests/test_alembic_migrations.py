import os
from io import StringIO

from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory


def _alembic_config() -> Config:
    backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    cfg = Config(os.path.join(backend_dir, "alembic.ini"))
    cfg.set_main_option("script_location", os.path.join(backend_dir, "alembic"))
    return cfg


def test_alembic_single_linear_head():
    cfg = _alembic_config()
    script = ScriptDirectory.from_config(cfg)
    heads = script.get_heads()
    assert heads == ["0011_eoffice_branch_tracking"]
    # Linearity: migrations must form a single straight chain from baseline.
    rev_hims = script.get_revision("0002_hospital_hims_config")
    assert rev_hims.down_revision == "0001_baseline"
    rev_vet = script.get_revision("0003_veterinary_hospital")
    assert rev_vet.down_revision == "0002_hospital_hims_config"
    rev_gon = script.get_revision("0004_gon_sync_hub")
    assert rev_gon.down_revision == "0003_veterinary_hospital"
    rev_ap = script.get_revision("0005_action_plans_me")
    assert rev_ap.down_revision == "0004_gon_sync_hub"
    rev_ap_txt = script.get_revision("0006_ap_title_text")
    assert rev_ap_txt.down_revision == "0005_action_plans_me"
    rev_pt = script.get_revision("0007_proc_training_portal")
    assert rev_pt.down_revision == "0006_ap_title_text"
    rev_pn = script.get_revision("0008_public_notices_cms")
    assert rev_pn.down_revision == "0007_proc_training_portal"
    rev_sec = script.get_revision("0009_sectoral_modules_db")
    assert rev_sec.down_revision == "0008_public_notices_cms"
    rev_eval = script.get_revision("0010_employee_evaluations")
    assert rev_eval.down_revision == "0009_sectoral_modules_db"
    rev_eoffice = script.get_revision("0011_eoffice_branch_tracking")
    assert rev_eoffice.down_revision == "0010_employee_evaluations"


def test_alembic_offline_sql_generation_succeeds(capsys):
    backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    cfg = Config(os.path.join(backend_dir, "alembic.ini"))
    cfg.set_main_option("script_location", os.path.join(backend_dir, "alembic"))
    command.upgrade(cfg, "head", sql=True)
    ddl = capsys.readouterr().out
    assert "CREATE TABLE tenants" in ddl
    assert "CREATE TABLE system_settings" in ddl
    assert "CREATE TABLE municipality_profile" in ddl
    assert "health_departments" in ddl
    assert "health_blood_stock" in ddl
    assert "health_immunization_schedule" in ddl
    assert "vet_hospital_animals" in ddl
    assert "vet_hospital_opd_visits" in ddl
    assert "vet_hospital_ehr_records" in ddl
    assert "vet_hospital_pharmacy_pricing" in ddl
    assert "vet_hospital_bills" in ddl
    assert "gon_connector_configs" in ddl
    assert "gon_sync_logs" in ddl
    assert "action_plan_items" in ddl
    assert "branch_monthly_progress_reports" in ddl
    assert "quarterly_executive_reports" in ddl
    assert "vendor_rosters" in ddl
    assert "procurement_notices" in ddl
    assert "vendor_submissions" in ddl
    assert "training_programs" in ddl
    assert "training_applications" in ddl
    assert "training_certificates" in ddl
    assert "public_notices_news" in ddl
    assert "municipal_sectoral_records" in ddl
    assert "staff_performance_evaluations" in ddl
    assert "eoffice_branch_routes" in ddl
    assert "INSERT INTO alembic_version" in ddl
