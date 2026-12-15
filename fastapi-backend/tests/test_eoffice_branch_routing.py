"""Tests for E-Office real Branch/Employee directory linking and branch-level file tracking."""
import uuid

from api.routers.auth import get_current_user
from core.database import SessionLocal
from main import app
from models.branch import Branch
from models.e_office import EOfficeBranchRoute, EOfficeFile, FileMovement
from models.employee import Employee
from models.user import UserRole
from tests.conftest import make_test_user


def test_eoffice_real_directory_and_branch_file_tracking(client):
    tenant = "helambu"
    tag = uuid.uuid4().hex[:6].upper()
    branch_from = f"पूर्वाधार विकास शाखा {tag}"
    branch_to = f"आर्थिक प्रशासन शाखा {tag}"
    b1_id = f"br-from-{tag}"
    b2_id = f"br-to-{tag}"
    emp1_id = f"emp-from-{tag}"
    emp2_id = f"emp-to-{tag}"
    file_no = f"FILE-TEST-{tag}"

    db = SessionLocal()
    created_file_id = None
    created_mov_id = None
    try:
        db.add(Branch(id=b1_id, tenant_id=tenant, name=branch_from, code=f"INF{tag[:3]}", type="palika", head_employee_name=f"ई. राम {tag}"))
        db.add(Branch(id=b2_id, tenant_id=tenant, name=branch_to, code=f"FIN{tag[:3]}", type="palika", head_employee_name=f"लेखा अधिकृत सीता {tag}"))
        db.add(Employee(id=emp1_id, tenant_id=tenant, employee_id=f"E1-{tag}", full_name=f"ई. राम {tag}", department=branch_from, designation="इन्जिनियर", is_department_head=True, service_status="कार्यरत (Active)"))
        db.add(Employee(id=emp2_id, tenant_id=tenant, employee_id=f"E2-{tag}", full_name=f"सीता {tag}", department=branch_to, designation="लेखा अधिकृत", is_department_head=True, service_status="कार्यरत (Active)"))
        db.commit()

        admin = make_test_user(UserRole.ADMIN, tenant_id=tenant, user_id=f"adm-{tag}")
        app.dependency_overrides[get_current_user] = lambda: admin

        # 1. Directory returns real branches & branch heads
        dir_res = client.get("/api/v1/e-office/directory", headers={"X-Tenant-Id": tenant})
        assert dir_res.status_code == 200
        d = dir_res.json()
        assert any(b["name"] == branch_to and "सीता" in (b.get("headEmployeeName") or "") for b in d["branches"])
        assert any(e["id"] == emp2_id and e["isDepartmentHead"] is True for e in d["employees"])

        # 2. Create real digital file in originating branch
        f_res = client.post(
            "/api/v1/e-office/files/",
            headers={"X-Tenant-Id": tenant},
            json={
                "file_no": file_no,
                "subject": f"सडक भुक्तानी फाइल {tag}",
                "classification": "General",
                "created_by_branch": branch_from,
                "current_owner_id": f"ई. राम {tag}",
            },
        )
        assert f_res.status_code == 201
        f_data = f_res.json()
        created_file_id = f_data["id"]
        assert f_data["current_branch"] == branch_from

        # 3. Dispatch file to target branch & branch head
        m_res = client.post(
            "/api/v1/e-office/movements/",
            headers={"X-Tenant-Id": tenant},
            json={
                "file_id": created_file_id,
                "from_branch": branch_from,
                "from_employee_id": f"ई. राम {tag}",
                "to_branch": branch_to,
                "to_employee_id": f"सीता {tag} (लेखा अधिकृत — {branch_to})",
                "action_requested": "निर्णय/स्वीकृतिका लागि पेश (Final Approval)",
                "remarks": "भुक्तानी टिप्पणी पेश गरिएको",
            },
        )
        assert m_res.status_code == 200
        m_data = m_res.json()
        created_mov_id = m_data["id"]
        assert m_data["to_branch"] == branch_to
        assert m_data["current_branch"] == branch_to

        # 4. Target branch filter & branch-summary show the tracked file under the target branch
        branch_files = client.get(f"/api/v1/e-office/files/?branch={branch_to}", headers={"X-Tenant-Id": tenant})
        assert branch_files.status_code == 200
        assert any(it["id"] == created_file_id for it in branch_files.json())

        sum_res = client.get("/api/v1/e-office/branch-summary", headers={"X-Tenant-Id": tenant})
        assert sum_res.status_code == 200
        target_sum = next(b for b in sum_res.json()["branches"] if b["branchName"] == branch_to)
        assert target_sum["activeFilesCount"] == 1
        assert target_sum["unreadCount"] == 1

        # 5. Acknowledge receipt in target branch clears unreadCount
        ack_res = client.post(f"/api/v1/e-office/movements/{created_mov_id}/acknowledge", headers={"X-Tenant-Id": tenant})
        assert ack_res.status_code == 200
        assert ack_res.json()["is_read"] is True
    finally:
        if created_file_id:
            db.query(EOfficeBranchRoute).filter(EOfficeBranchRoute.file_id == created_file_id).delete()
        if created_mov_id:
            db.query(FileMovement).filter(FileMovement.id == created_mov_id).delete()
        if created_file_id:
            db.query(EOfficeFile).filter(EOfficeFile.id == created_file_id).delete()
        db.query(Employee).filter(Employee.id.in_([emp1_id, emp2_id])).delete(synchronize_session=False)
        db.query(Branch).filter(Branch.id.in_([b1_id, b2_id])).delete(synchronize_session=False)
        db.commit()
        db.close()
