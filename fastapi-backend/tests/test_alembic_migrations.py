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
    assert heads == ["0002_hospital_hims_config"]
    # Linearity: the hospital HIMS migration must sit directly on the baseline.
    rev = script.get_revision("0002_hospital_hims_config")
    assert rev.down_revision == "0001_baseline"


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
    assert "INSERT INTO alembic_version" in ddl
