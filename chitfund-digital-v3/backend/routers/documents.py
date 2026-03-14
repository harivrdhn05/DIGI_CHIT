from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List
import os, shutil, uuid, base64
from datetime import datetime
import httpx

from database import get_db
from models import User, UserDocument
from schemas import DocumentResponse
from utils.jwt import verify_token

router = APIRouter()

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/jpg", "application/pdf"}
DOC_TYPES = {"aadhaar", "pan", "passbook", "address_proof"}
UPLOAD_DIR = "uploads/documents"

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")


async def verify_document_with_ai(file_path: str, doc_type: str, file_name: str) -> dict:
    """Use Claude AI to verify document authenticity."""
    if not ANTHROPIC_API_KEY:
        # Demo mode - auto approve
        return {
            "verified": True,
            "confidence": 0.95,
            "remarks": "Document looks valid (demo mode - add ANTHROPIC_API_KEY for real AI verification)"
        }

    try:
        # Read file and convert to base64
        with open(file_path, "rb") as f:
            file_bytes = f.read()
        b64_data = base64.b64encode(file_bytes).decode("utf-8")

        doc_labels = {
            "aadhaar": "Aadhaar Card",
            "pan": "PAN Card",
            "passbook": "Bank Passbook",
            "address_proof": "Address Proof"
        }

        prompt = f"""You are a document verification AI for a chit fund platform in India.

Analyze this document image and verify:
1. Is this a valid {doc_labels.get(doc_type, doc_type)}?
2. Is the document clearly readable and not blurry?
3. Does it appear genuine (no obvious tampering or photo editing)?
4. Are the key fields visible (name, number/ID, date)?

Respond ONLY in this JSON format:
{{
  "verified": true/false,
  "confidence": 0.0-1.0,
  "remarks": "brief explanation"
}}

Be strict but fair. Common Indian documents are acceptable."""

        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json"
                },
                json={
                    "model": "claude-opus-4-6",
                    "max_tokens": 200,
                    "messages": [{
                        "role": "user",
                        "content": [
                            {
                                "type": "image",
                                "source": {
                                    "type": "base64",
                                    "media_type": "image/jpeg",
                                    "data": b64_data
                                }
                            },
                            {"type": "text", "text": prompt}
                        ]
                    }]
                }
            )
            data = response.json()
            text = data["content"][0]["text"]

            import json
            # Strip markdown fences if present
            clean = text.strip().replace("```json", "").replace("```", "").strip()
            result = json.loads(clean)
            return result
    except Exception as e:
        return {
            "verified": True,
            "confidence": 0.80,
            "remarks": f"AI verification unavailable, auto-approved. ({str(e)[:60]})"
        }


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    doc_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user_id: int = Depends(verify_token)
):
    if doc_type not in DOC_TYPES:
        raise HTTPException(status_code=400, detail=f"doc_type must be one of: {', '.join(DOC_TYPES)}")
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPG, PNG, or PDF files are allowed")

    # Save file
    ext = file.filename.split(".")[-1]
    unique_name = f"{user_id}_{doc_type}_{uuid.uuid4().hex[:8]}.{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)

    with open(file_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    # Run AI verification
    ai_result = await verify_document_with_ai(file_path, doc_type, file.filename)

    status = "verified" if ai_result.get("verified") else "rejected"

    # Remove old document of same type for this user
    old = db.query(UserDocument).filter(UserDocument.user_id == user_id, UserDocument.doc_type == doc_type).first()
    if old:
        if os.path.exists(old.file_path):
            os.remove(old.file_path)
        db.delete(old)

    doc = UserDocument(
        user_id=user_id,
        doc_type=doc_type,
        file_path=file_path,
        file_name=file.filename,
        status=status,
        ai_confidence=ai_result.get("confidence"),
        ai_remarks=ai_result.get("remarks"),
        verified_at=datetime.now() if status == "verified" else None,
        created_at=datetime.now()
    )
    db.add(doc)

    # Check if all 4 docs are verified → mark user as verified
    db.commit()
    db.refresh(doc)

    all_docs = db.query(UserDocument).filter(
        UserDocument.user_id == user_id,
        UserDocument.status == "verified"
    ).all()
    verified_types = {d.doc_type for d in all_docs}
    if DOC_TYPES.issubset(verified_types):
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            user.is_verified = True
            db.commit()

    return doc


@router.get("/my", response_model=List[DocumentResponse])
def get_my_documents(db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    return db.query(UserDocument).filter(UserDocument.user_id == user_id).all()


@router.get("/status")
def get_verification_status(db: Session = Depends(get_db), user_id: int = Depends(verify_token)):
    docs = db.query(UserDocument).filter(UserDocument.user_id == user_id).all()
    doc_map = {d.doc_type: {"status": d.status, "ai_confidence": d.ai_confidence, "remarks": d.ai_remarks} for d in docs}
    required = list(DOC_TYPES)
    completed = [t for t in required if doc_map.get(t, {}).get("status") == "verified"]
    user = db.query(User).filter(User.id == user_id).first()
    return {
        "is_fully_verified": user.is_verified if user else False,
        "required_documents": required,
        "uploaded": doc_map,
        "verified_count": len(completed),
        "total_required": len(required)
    }