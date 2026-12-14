from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Scan, User
from app.schemas import ScanResponse
from app.services.analyzer import ModelInferenceError, ModelUnavailableError, analyze_image

router = APIRouter(prefix="/scans", tags=["scans"])
MAX_IMAGE_BYTES = 10 * 1024 * 1024


@router.post("", response_model=ScanResponse, status_code=status.HTTP_201_CREATED)
async def create_scan(
    image: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    database: Session = Depends(get_db),
):
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=415, detail="Upload must be an image.")
    image_bytes = await image.read(MAX_IMAGE_BYTES + 1)
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image must be 10 MB or smaller.")
    try:
        result = await analyze_image(image_bytes, image.content_type)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except ModelUnavailableError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ModelInferenceError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    scan = Scan(user_id=current_user.id, **result)
    database.add(scan)
    database.commit()
    database.refresh(scan)
    return scan


@router.get("", response_model=list[ScanResponse])
def list_scans(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    database: Session = Depends(get_db),
):
    return list(database.scalars(
        select(Scan)
        .where(Scan.user_id == current_user.id)
        .order_by(Scan.created_at.desc())
        .offset(max(skip, 0))
        .limit(min(max(limit, 1), 100))
    ))


@router.get("/{scan_id}", response_model=ScanResponse)
def get_scan(
    scan_id: int,
    current_user: User = Depends(get_current_user),
    database: Session = Depends(get_db),
):
    scan = database.scalar(select(Scan).where(Scan.id == scan_id, Scan.user_id == current_user.id))
    if scan is None:
        raise HTTPException(status_code=404, detail="Scan not found.")
    return scan


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def clear_scans(
    current_user: User = Depends(get_current_user),
    database: Session = Depends(get_db),
):
    scans = database.scalars(select(Scan).where(Scan.user_id == current_user.id)).all()
    for scan in scans:
        database.delete(scan)
    database.commit()
    return None


@router.delete("/{scan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scan(
    scan_id: int,
    current_user: User = Depends(get_current_user),
    database: Session = Depends(get_db),
):
    scan = database.scalar(select(Scan).where(Scan.id == scan_id, Scan.user_id == current_user.id))
    if scan is None:
        raise HTTPException(status_code=404, detail="Scan not found.")
    database.delete(scan)
    database.commit()
    return None
