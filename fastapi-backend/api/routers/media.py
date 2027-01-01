from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from fastapi.responses import FileResponse
from typing import Optional
import os
import re
import time
import base64
from models.user import User
from core.permissions import is_central_admin, require_staff_access
from core.tenant import TenantContext, get_tenant_context
from schemas.media import (
    FileUploadResponse,
    Base64UploadPayload,
    Base64UploadResponse,
    MediaStatusResponse
)

router = APIRouter(
    prefix="/api/v1/media",
    tags=["Media & File Uploads"]
)

ALLOWED_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf', '.xlsx', '.xls', '.csv', '.doc', '.docx'}
_BLOCKED_DOWNLOAD_EXTS = ('.svg', '.html', '.htm', '.js', '.mjs', '.xhtml', '.xml', '.exe', '.bat', '.ps1', '.php')
ALLOWED_MIME_TYPES = {
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/csv',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

MAX_UPLOAD_BYTES = 15 * 1024 * 1024
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'uploads')
PRIVATE_UPLOAD_DIR = os.path.join(UPLOAD_DIR, 'private')
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(PRIVATE_UPLOAD_DIR, exist_ok=True)


def sanitize_tenant_slug(tenant_id: Optional[str]) -> str:
    slug = "".join(ch for ch in str(tenant_id or "default").strip().lower() if ch.isalnum() or ch in ("-", "_"))
    return slug[:64] or "default"


def verify_magic_bytes(ext_lower: str, contents: bytes) -> bool:
    """Validate actual file signature (magic bytes) to prevent extension/MIME spoofing."""
    if not contents:
        return False
    head = contents[:16]
    if ext_lower in ('.jpg', '.jpeg'):
        return head.startswith(b'\xff\xd8\xff')
    if ext_lower == '.png':
        return head.startswith(b'\x89PNG\r\n\x1a\n')
    if ext_lower == '.gif':
        return head.startswith(b'GIF87a') or head.startswith(b'GIF89a')
    if ext_lower == '.webp':
        return len(head) >= 12 and head[:4] == b'RIFF' and head[8:12] == b'WEBP'
    if ext_lower == '.pdf':
        return head.lstrip().startswith(b'%PDF-')
    if ext_lower in ('.docx', '.xlsx'):
        return head.startswith((b'PK\x03\x04', b'PK\x05\x06', b'PK\x07\x08'))
    if ext_lower in ('.doc', '.xls'):
        return head.startswith(b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1')
    if ext_lower == '.csv':
        sample = contents[:4096]
        if b'\x00' in sample:
            return False
        try:
            sample.decode('utf-8-sig', errors='strict')
            return True
        except UnicodeDecodeError:
            return False
    return False


@router.get("", response_model=MediaStatusResponse)
def get_media_status():
    return MediaStatusResponse(
        module="media",
        status="operational",
        data=[],
        allowedExtensions=list(ALLOWED_EXTENSIONS)
    )


@router.post("/upload", response_model=FileUploadResponse)
async def upload_file(
    file: UploadFile = File(...),
    purpose: str = Form("public"),
    current_user: User = Depends(require_staff_access),
    ctx: TenantContext = Depends(get_tenant_context),
):
    raw_name = os.path.basename(file.filename or "media.jpg")
    _, ext = os.path.splitext(raw_name)
    ext_lower = ext.lower()

    if ext_lower not in ALLOWED_EXTENSIONS or (file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES):
        raise HTTPException(
            status_code=400,
            detail="अमान्य फाइल प्रकार! तस्बिर (.jpg, .png, .webp), PDF, Word (.docx) वा Excel/CSV मात्र स्वीकार गरिन्छ।"
        )

    contents = await file.read()
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="फाइल आकार १५ MB भन्दा बढी हुन सक्दैन।")

    if not verify_magic_bytes(ext_lower, contents):
        raise HTTPException(
            status_code=400,
            detail="फाइल सामग्री यसको एक्सटेन्सनसँग मेल खाँदैन (Invalid file signature)।"
        )

    tenant_slug = sanitize_tenant_slug(ctx.effective_tenant_id)
    unique_suffix = f"{int(time.time() * 1000)}-{os.urandom(4).hex()}"
    filename = f"media-{unique_suffix}{ext_lower}"

    is_private = str(purpose or "public").strip().lower() == "private"
    base_dir = os.path.join(PRIVATE_UPLOAD_DIR, tenant_slug) if is_private else os.path.join(UPLOAD_DIR, tenant_slug)
    os.makedirs(base_dir, exist_ok=True)
    file_path = os.path.join(base_dir, filename)

    with open(file_path, "wb") as f:
        f.write(contents)

    public_url = (
        f"/api/v1/media/private/{tenant_slug}/{filename}"
        if is_private
        else f"/uploads/{tenant_slug}/{filename}"
    )
    return FileUploadResponse(
        url=public_url,
        filename=filename,
        size=len(contents),
        mimetype=file.content_type or "image/jpeg"
    )


@router.post("/upload-base64", response_model=Base64UploadResponse)
def upload_base64(
    payload: Base64UploadPayload,
    current_user: User = Depends(require_staff_access),
    ctx: TenantContext = Depends(get_tenant_context),
):
    if not payload.image:
        raise HTTPException(status_code=400, detail="तस्बिर डेटा प्राप्त भएन")

    match = re.match(r"^data:([A-Za-z-+\/]+);base64,(.+)$", payload.image)
    if not match:
        raise HTTPException(status_code=400, detail="अमान्य base64 डेटा ढाँचा")

    mime_type = match.group(1).lower()
    if mime_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(status_code=400, detail="अमान्य तस्बिर प्रकार! केवल JPG/PNG/WEBP base64 स्वीकार गरिन्छ।")

    try:
        data_bytes = base64.b64decode(match.group(2), validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="base64 डिकोड गर्न सकिएन")

    if len(data_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="तस्बिर आकार १५ MB भन्दा बढी हुन सक्दैन।")

    ext = ".png" if "png" in mime_type else (".webp" if "webp" in mime_type else ".jpg")
    if not verify_magic_bytes(ext, data_bytes):
        raise HTTPException(status_code=400, detail="अमान्य तस्बिर सामग्री (Invalid image signature)।")

    prefix = f"scan-{int(time.time() * 1000)}-{os.urandom(3).hex()}"
    safe_base = os.path.basename(payload.filename or "").strip()
    if safe_base and re.match(r"^[A-Za-z0-9_.-]+$", safe_base):
        stem, orig_ext = os.path.splitext(safe_base)
        final_ext = orig_ext.lower() if orig_ext.lower() in (".jpg", ".jpeg", ".png", ".webp") else ext
        if not verify_magic_bytes(final_ext, data_bytes):
            final_ext = ext
        filename = f"{prefix}-{stem[:40]}{final_ext}"
    else:
        filename = f"{prefix}{ext}"

    tenant_slug = sanitize_tenant_slug(ctx.effective_tenant_id)
    tenant_dir = os.path.join(UPLOAD_DIR, tenant_slug)
    os.makedirs(tenant_dir, exist_ok=True)
    file_path = os.path.join(tenant_dir, filename)

    with open(file_path, "wb") as f:
        f.write(data_bytes)

    return Base64UploadResponse(
        url=f"/uploads/{tenant_slug}/{filename}",
        filename=filename,
        size=len(data_bytes)
    )


@router.get("/private/{tenant_slug}/{filename:path}")
def download_private_file(
    tenant_slug: str,
    filename: str,
    current_user: User = Depends(require_staff_access),
    ctx: TenantContext = Depends(get_tenant_context),
):
    """Authenticated, tenant-isolated download endpoint for private municipal/citizen documents."""
    req_slug = sanitize_tenant_slug(tenant_slug)
    if req_slug != tenant_slug.strip().lower():
        raise HTTPException(status_code=400, detail="अमान्य पालिका पहिचानकर्ता।")

    if not is_central_admin(current_user):
        allowed_lower = {sanitize_tenant_slug(x) for x in (ctx.allowed_tenant_ids or []) if x}
        if not ctx.is_all and req_slug not in allowed_lower:
            raise HTTPException(status_code=403, detail="अर्को पालिकाको निजी कागजातमा पहुँच अनुमति छैन।")

    normalized_name = filename.replace("\\", "/").lstrip("/")
    if not normalized_name or ".." in normalized_name.split("/") or any(normalized_name.lower().endswith(e) for e in _BLOCKED_DOWNLOAD_EXTS):
        raise HTTPException(status_code=403, detail="अमान्य फाइल पथ।")

    tenant_root = os.path.realpath(os.path.join(PRIVATE_UPLOAD_DIR, req_slug))
    target_path = os.path.realpath(os.path.join(tenant_root, normalized_name))
    if not target_path.startswith(tenant_root + os.sep) or not os.path.isfile(target_path):
        raise HTTPException(status_code=404, detail="कागजात फेला परेन।")

    return FileResponse(
        target_path,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'; sandbox",
            "Cache-Control": "private, no-store",
        },
    )
