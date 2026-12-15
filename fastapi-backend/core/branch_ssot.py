"""
Centralized Official Branch Single Source of Truth (SSOT) Service.

All municipal modules resolve, validate, and cascade-sync branch references strictly
against the tenant's official `branches` table managed via `/app/admin?tab=branches`.
Zero municipality hardcoding: every tenant resolves strictly against its own rows.
"""
from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Sequence, Tuple
from sqlalchemy import text
from sqlalchemy.orm import Session

from core.tenant import TenantContext
from models.branch import Branch

_NEP_TO_ENG = str.maketrans("०१२३४५६७८९", "0123456789")
_WARD_RE = re.compile(r"(?:वडा|ward)\s*(?:नं\.?|न\.?|no\.?|-)?\s*([०-९0-9]+)", re.IGNORECASE)

# Exact short-form abbreviations used in HRMS/legacy registers -> domain_key
_EXACT_ABBR_DOMAIN: Dict[str, str] = {
    "प्र.शा.": "admin",
    "प्रशा": "admin",
    "पाँप्राअ": "hospital",
    "खासुके": "health",
    "स्वाशा": "health",
    "साप": "social_dev",
    "पशा": "livestock",
    "पुविशा": "infrastructure",
    "न्यास": "judicial",
    "उशा": "employment_enterprise",
}

# Semantic domain buckets: (domain_key, input_keywords, official_branch_match_keywords, official_codes)
_SEMANTIC_DOMAINS: List[Tuple[str, Tuple[str, ...], Tuple[str, ...], Tuple[str, ...]]] = [
    (
        "hospital",
        ("पाँप्राअ", "प्राथमिक अस्पताल", "अस्पताल", "hospital", "tipeni"),
        ("अस्पताल", "hospital"),
        ("TIPENI", "HSP"),
    ),
    (
        "health",
        ("स्वास्थ्य", "खासुके", "पोषण", "खोप", "आयुर्वेद", "मानसिक", "मातृत्व", "health", "clinic", "स्वास्थ्य चौकी"),
        ("स्वास्थ्य", "health"),
        ("HLT",),
    ),
    (
        "education",
        ("शिक्षा", "विद्यालय", "युवा", "खेलकुद", "छात्रवृत्ति", "दिवा खाजा", "education", "school", "iemis"),
        ("शिक्षा", "युवा", "खेलकुद", "education"),
        ("EDU",),
    ),
    (
        "library_museum",
        ("पुस्तकालय", "संग्रालय", "संग्रहालय", "library", "museum"),
        ("पुस्तकालय", "संग्रालय", "संग्रहालय"),
        ("SANGRALAYA", "LIB"),
    ),
    (
        "women_children",
        ("महिला", "बालबालिका", "ज्येष्ठ नागरिक", "अपाङ्गता", "अपांगता", "लैङ्गिक", "लैंगिक", "समावेशीकरण", "बालविवाह", "बाल अधिकार", "gesi", "women", "children"),
        ("महिला", "बालबालिका", "ज्येष्ठ नागरिक"),
        ("WCS",),
    ),
    (
        "livestock",
        ("पशु", "पशुपन्छी", "भेटेरिनरी", "दुग्ध", "गाई", "भैँसी", "बाख्रा", "livestock", "veterinary"),
        ("पशु", "livestock"),
        ("LIV",),
    ),
    (
        "agriculture",
        ("कृषि", "सिँचाइ", "सिचाई", "बीउ", "विउ", "बाली", "मलखाद", "कृषक", "agriculture", "agri"),
        ("कृषि", "agriculture"),
        ("AGR",),
    ),
    (
        "infrastructure",
        ("पूर्वाधार", "इन्जिनियरिङ", "प्राविधिक", "सडक", "पुल", "भवन", "खानेपानी", "भौतिक", "यातायात", "ऊर्जा", "infrastructure", "engineering"),
        ("पूर्वाधार", "प्राविधिक", "भौतिक", "infrastructure"),
        ("INF",),
    ),
    (
        "audit",
        ("आन्तरिक लेखा", "लेखा परीक्षण", "लेखापरीक्षण", "बेरुजु", "audit"),
        ("लेखा परीक्षण", "आन्तरिक लेखा", "audit"),
        ("AUD",),
    ),
    (
        "finance",
        ("आर्थिक प्रशासन", "लेखा शाखा", "राजस्व", "राजश्व", "सम्पत्ति कर", "स्थानीय कर", "कर संकलन", "बजेट तर्जुमा", "sutra", "finance", "revenue", "accounts"),
        ("आर्थिक प्रशासन", "राजस्व", "finance"),
        ("FIN",),
    ),
    (
        "it",
        ("सूचना प्रविधि", "ई-गभर्नेन्स", "अभिलेख व्यवस्थापन", "डिजिटल", "सफ्टवेयर", "इन्टरनेट", "gis", "(it)", " it ", "ict"),
        ("सूचना प्रविधि", "अभिलेख"),
        ("ITR",),
    ),
    (
        "employment_enterprise",
        ("श्रम", "उद्यम", "रोजगार", "मेड्पा", "medpa", "सहकारी", "उद्योग", "पर्यटन", "वाणिज्य", "employment", "enterprise"),
        ("श्रम", "उद्यम", "रोजगार"),
        ("EMP",),
    ),
    (
        "social_dev",
        ("सामाजिक विकास", "सामाजिक सुरक्षा", "पञ्जीकरण", "पंजिकरण", "दलित", "जनजाति", "आदिवासी", "आदिबासि", "भूमि व्यवस्था", "social"),
        ("सामाजिक", "आर्थिक विकास", "social"),
        ("SOC",),
    ),
    (
        "judicial",
        ("न्यायिक", "न्यायीक", "कानुनी सहायता", "कानूनी सहायता", "इजलास", "judicial", "legal"),
        ("न्यायिक", "न्यायीक", "कानुनी", "कानूनी"),
        ("NYAIK", "JUD"),
    ),
    (
        "disaster_env",
        ("विपद्", "विपद", "वातावरण", "वन ", "फोहोर", "जलवायु", "disaster", "environment"),
        ("विपद्", "विपद", "वातावरण"),
        ("ENV", "DIS"),
    ),
    (
        "admin",
        ("प्र.शा.", "सामान्य प्रशासन", "प्रशासन शाखा", "प्रशासन तथा", "सुशासन", "कर्मचारी प्रशासन", "प्रमुख प्रशासकीय", "दर्ता", "चलानी", "सेवा प्रवाह तथा सूचना", "governance"),
        ("प्रशासन", "सामान्य प्रशासन"),
        ("ADMIN",),
    ),
]


def _norm(val: Optional[str]) -> str:
    return re.sub(r"\s+", " ", str(val or "").strip()).lower()


def _extract_ward_num(text_val: Optional[str]) -> Optional[int]:
    if not text_val:
        return None
    m = _WARD_RE.search(str(text_val))
    if not m:
        return None
    try:
        num = int(m.group(1).translate(_NEP_TO_ENG))
        return num if num > 0 else None
    except Exception:
        return None


def get_official_branches(
    db: Session,
    ctx: TenantContext,
    branch_type: Optional[str] = None,
    include_inactive: bool = False,
) -> List[Branch]:
    """Returns canonical Branch rows for the current tenant from `/app/admin?tab=branches`."""
    q = ctx.filter_query(db.query(Branch), Branch)
    if not include_inactive:
        q = q.filter(Branch.status != "inactive")
    if branch_type and branch_type != "all":
        q = q.filter(Branch.type == branch_type)
    return q.order_by(Branch.type.asc(), Branch.ward_number.asc(), Branch.name.asc()).all()


def get_default_branch(db: Session, ctx: TenantContext, branches: Optional[Sequence[Branch]] = None) -> Optional[Branch]:
    """Returns the tenant's primary administration branch (or first active palika branch)."""
    pool = list(branches) if branches is not None else get_official_branches(db, ctx)
    if not pool:
        return None
    palika = [b for b in pool if (b.type or "palika") == "palika"]
    for b in palika:
        low = _norm(b.name)
        code = (b.code or "").strip().upper()
        if code in ("ADMIN",) or low in ("प्रशासन शाखा", "सामान्य प्रशासन शाखा"):
            return b
    for b in palika:
        low = _norm(b.name)
        if "प्रशासन" in low and "आर्थिक" not in low:
            return b
    return palika[0] if palika else pool[0]


def _find_branch_by_domain(
    domain_key: str,
    branch_keywords: Tuple[str, ...],
    codes: Tuple[str, ...],
    palika_branches: Sequence[Branch],
) -> Optional[Branch]:
    # 1. Match by official branch name keywords first (prevents mismatched codes like ADM on women branch)
    for b in palika_branches:
        bname = _norm(b.name)
        if any(kw.lower() in bname for kw in branch_keywords):
            # Guard against "आर्थिक प्रशासन शाखा" matching generic "प्रशासन" for admin domain
            if domain_key == "admin" and "आर्थिक" in bname:
                continue
            return b
    # 2. Match by code
    upper_codes = {c.upper() for c in codes}
    for b in palika_branches:
        if (b.code or "").strip().upper() in upper_codes:
            return b
    return None


def resolve_official_branch(
    db: Session,
    ctx: TenantContext,
    raw_name: Optional[str] = None,
    branch_id: Optional[str] = None,
    sector: Optional[str] = None,
    sub_sector: Optional[str] = None,
    title: Optional[str] = None,
    cost_center: Optional[str] = None,
    branches: Optional[Sequence[Branch]] = None,
    fallback_default: bool = False,
) -> Optional[Branch]:
    """
    Resolves a branch_id, raw branch/department name, or sectoral context strictly to
    an official `Branch` row belonging to the current tenant.
    """
    pool = list(branches) if branches is not None else get_official_branches(db, ctx)
    if not pool:
        return None

    palika_pool = [b for b in pool if (b.type or "palika") == "palika"]
    ward_pool = [b for b in pool if (b.type or "") == "ward"]

    # 1. Exact ID match
    if branch_id:
        bid = str(branch_id).strip()
        for b in pool:
            if b.id == bid:
                return b

    raw = str(raw_name or "").strip()
    raw_n = _norm(raw)

    # 2. Exact name, code, or exact legacy abbreviation match
    if raw_n:
        for b in pool:
            if _norm(b.name) == raw_n:
                return b
        raw_upper = raw.upper()
        for b in pool:
            if b.code and b.code.strip().upper() == raw_upper:
                return b
        abbr_domain = _EXACT_ABBR_DOMAIN.get(raw_n)
        if abbr_domain:
            for dk, _, br_kws, codes in _SEMANTIC_DOMAINS:
                if dk == abbr_domain:
                    matched_abbr = _find_branch_by_domain(dk, br_kws, codes, palika_pool)
                    if matched_abbr:
                        return matched_abbr

        # 3. Ward office match (e.g., "वडा नं. १", "वडा-५", "Ward 3")
        wnum = _extract_ward_num(raw)
        if wnum is not None:
            for b in ward_pool:
                if b.ward_number == wnum or _extract_ward_num(b.name) == wnum:
                    return b

        # 4. Clean substring containment against official palika branch names
        for b in palika_pool:
            bn = _norm(b.name)
            if len(bn) >= 4 and (bn in raw_n or (len(raw_n) >= 4 and raw_n in bn)):
                if "आर्थिक" in bn and "आर्थिक" not in raw_n and "लेखा" not in raw_n and "राजस्व" not in raw_n:
                    continue
                return b

    # 5. Semantic keyword resolution on raw_name first, then combined sectoral context
    search_sources: List[str] = []
    if raw_n:
        # Special split: "कृषि तथा पशुपन्छी विकास शाखा" uses title/sub_sector to distinguish livestock vs agriculture
        if "कृषि" in raw_n and "पशु" in raw_n:
            ctx_text = _norm(f"{sub_sector or ''} {title or ''} {cost_center or ''}")
            if any(k in ctx_text for k in ("पशु", "भेटेरिनरी", "दुग्ध", "गाई", "भैँसी", "बाख्रा", "livestock")):
                liv = _find_branch_by_domain("livestock", ("पशु", "livestock"), ("LIV",), palika_pool)
                if liv:
                    return liv
            agr = _find_branch_by_domain("agriculture", ("कृषि", "agriculture"), ("AGR",), palika_pool)
            if agr:
                return agr
        search_sources.append(raw_n)

    ctx_combined = _norm(f"{cost_center or ''} {sector or ''} {sub_sector or ''} {title or ''}")
    if ctx_combined:
        search_sources.append(ctx_combined)

    for src in search_sources:
        for domain_key, in_kws, br_kws, codes in _SEMANTIC_DOMAINS:
            if any(kw.lower() in src for kw in in_kws):
                matched = _find_branch_by_domain(domain_key, br_kws, codes, palika_pool)
                if matched:
                    return matched
                # If disaster/env branch is not separately defined in this palika, map to admin or infrastructure
                if domain_key == "disaster_env":
                    fallback_b = (
                        _find_branch_by_domain("admin", ("प्रशासन", "सामान्य प्रशासन"), ("ADMIN",), palika_pool)
                        or _find_branch_by_domain("infrastructure", ("पूर्वाधार",), ("INF",), palika_pool)
                    )
                    if fallback_b:
                        return fallback_b

    return get_default_branch(db, ctx, pool) if fallback_default else None


# Tables & columns storing tenant branch names that must stay synchronized with `branches`.
_CASCADE_TEXT_TARGETS: List[Tuple[str, str]] = [
    ("action_plan_items", "branch_name"),
    ("action_plan_items", "responsible_person"),
    ("branch_monthly_progress_reports", "branch_name"),
    ("employees", "department"),
    ("darta", "department"),
    ("darta", "assignedBranch"),
    ("chalani", "department"),
    ("official_circulars", "senderBranch"),
    ("unit_to_palika_letters", "targetBranch"),
    ("complaints", "assignedDepartment"),
    ("employee_tasks", "department"),
    ("public_assets", "department"),
    ("open_data_records", "authorOrDepartment"),
    ("public_notices_news", "branch_name"),
    ("rti_requests", "assignedDepartment"),
    ("eoffice_files", "created_by_branch"),
    ("eoffice_branch_routes", "from_branch"),
    ("eoffice_branch_routes", "to_branch"),
    ("staff_performance_evaluations", "branch_name"),
    ("quarterly_executive_reports", "branch_scope"),
]


def _tenant_keys_for_sql(ctx: TenantContext) -> List[str]:
    keys = list(getattr(ctx, "allowed_tenant_ids", None) or getattr(ctx, "aliases", None) or [])
    if ctx.effective_tenant_id and ctx.effective_tenant_id not in keys:
        keys.append(ctx.effective_tenant_id)
    if ctx.tenant_id and ctx.tenant_id not in keys:
        keys.append(ctx.tenant_id)
    if ctx.tenant_subdomain and ctx.tenant_subdomain not in keys:
        keys.append(ctx.tenant_subdomain)
    return list(dict.fromkeys(k for k in keys if k))


def cascade_rename_branch(
    db: Session,
    ctx: TenantContext,
    old_name: str,
    new_name: str,
    branch_id: Optional[str] = None,
) -> Dict[str, int]:
    """
    Propagates an official branch rename from `/app/admin?tab=branches` across all
    referencing module tables for the current tenant so data stays 100% consistent.
    """
    old_clean = str(old_name or "").strip()
    new_clean = str(new_name or "").strip()
    if not old_clean or not new_clean or old_clean == new_clean:
        return {}

    t_keys = _tenant_keys_for_sql(ctx)
    if not t_keys:
        return {}

    updated_counts: Dict[str, int] = {}
    for table_name, col_name in _CASCADE_TEXT_TARGETS:
        try:
            res = db.execute(
                text(
                    f'UPDATE "{table_name}" SET "{col_name}" = :new_name '
                    f'WHERE tenant_id = ANY(:t_keys) AND TRIM("{col_name}") = :old_name'
                ),
                {"new_name": new_clean, "old_name": old_clean, "t_keys": t_keys},
            )
            if res.rowcount:
                updated_counts[f"{table_name}.{col_name}"] = int(res.rowcount)
        except Exception:
            db.rollback()

    # Also sync action_plan_items linked via branch_id directly
    if branch_id:
        try:
            res = db.execute(
                text(
                    'UPDATE "action_plan_items" SET "branch_name" = :new_name '
                    'WHERE tenant_id = ANY(:t_keys) AND "branch_id" = :bid AND "branch_name" <> :new_name'
                ),
                {"new_name": new_clean, "t_keys": t_keys, "bid": branch_id},
            )
            if res.rowcount:
                updated_counts["action_plan_items.by_branch_id"] = int(res.rowcount)
        except Exception:
            db.rollback()

    return updated_counts


def sync_tenant_module_branches(db: Session, ctx: TenantContext) -> Dict[str, Any]:
    """
    Audits and normalizes existing branch/department values across all tenant modules
    so they point to the tenant's official `/app/admin?tab=branches` names (and branch_id).
    Leaves non-branch institutional labels (e.g. external committees) untouched if unmatched.
    """
    official = get_official_branches(db, ctx, include_inactive=False)
    if not official:
        return {"officialBranchCount": 0, "totalUpdatedRows": 0, "details": {}}

    official_names_set = {_norm(b.name) for b in official}
    t_keys = _tenant_keys_for_sql(ctx)
    details: Dict[str, int] = {}
    total_updated = 0

    # 1. Special handling for action_plan_items (has sector/sub_sector/program_title + branch_id)
    try:
        from models.action_plan import ActionPlanItem

        ap_rows = ctx.filter_query(db.query(ActionPlanItem), ActionPlanItem).all()
        ap_updated = 0
        for item in ap_rows:
            cur_name = str(item.branch_name or "").strip()
            matched = resolve_official_branch(
                db,
                ctx,
                raw_name=cur_name,
                branch_id=item.branch_id,
                sector=item.sector,
                sub_sector=item.sub_sector,
                title=item.program_title,
                branches=official,
                fallback_default=True,
            )
            if matched and (item.branch_name != matched.name or item.branch_id != matched.id or item.responsible_person != matched.name):
                item.branch_name = matched.name
                item.branch_id = matched.id
                item.responsible_person = matched.name
                ap_updated += 1
        if ap_updated:
            details["action_plan_items"] = ap_updated
            total_updated += ap_updated
    except Exception:
        db.rollback()

    # 2. Generic text-column normalization across all other module tables
    for table_name, col_name in _CASCADE_TEXT_TARGETS:
        if table_name == "action_plan_items":
            continue
        try:
            distinct_vals = db.execute(
                text(
                    f'SELECT DISTINCT "{col_name}" FROM "{table_name}" '
                    f'WHERE tenant_id = ANY(:t_keys) AND "{col_name}" IS NOT NULL AND TRIM("{col_name}") <> \'\''
                ),
                {"t_keys": t_keys},
            ).fetchall()
            col_updated = 0
            for (raw_val,) in distinct_vals:
                if _norm(raw_val) in official_names_set:
                    continue
                matched = resolve_official_branch(
                    db,
                    ctx,
                    raw_name=str(raw_val),
                    branches=official,
                    fallback_default=False,
                )
                if matched and matched.name != str(raw_val).strip():
                    res = db.execute(
                        text(
                            f'UPDATE "{table_name}" SET "{col_name}" = :new_name '
                            f'WHERE tenant_id = ANY(:t_keys) AND "{col_name}" = :old_val'
                        ),
                        {"new_name": matched.name, "t_keys": t_keys, "old_val": raw_val},
                    )
                    col_updated += int(res.rowcount or 0)
            if col_updated:
                details[f"{table_name}.{col_name}"] = col_updated
                total_updated += col_updated
        except Exception:
            db.rollback()

    db.commit()
    return {
        "officialBranchCount": len(official),
        "totalUpdatedRows": total_updated,
        "details": details,
    }
