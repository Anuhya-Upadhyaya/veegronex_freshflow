
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin, get_current_user
from app.db.session import get_db
from app.models.correction_request import PriceCorrectionRequest
from app.models.price_entry import PriceEntry
from app.models.user import User
from app.schemas.price_correction import (
    CorrectionCreate,
    CorrectionResponse,
    CorrectionReview,
)

router = APIRouter(tags=["Price Corrections"])

VALID_STATUSES = {"pending", "approved", "rejected"}


def _to_response(req: PriceCorrectionRequest, entry: PriceEntry) -> dict:
    """
    Convert the database model into the existing frontend response format.

    The response field names are intentionally preserved for compatibility.
    """

    return {
        "id": req.id,
        "price_entry_id": req.entry_id,
        "vegetable": entry.vegetable,
        "unit": entry.unit,
        "entry_date": entry.entry_date,
        "entry_created_at": entry.created_at,
        "requested_by_user_id": req.user_id,
        "requester_name": req.submitter_name,
        "original_price": req.original_price,
        "proposed_price": req.proposed_price,
        "reason": req.reason,
        "status": req.status,
        "created_at": req.created_at,
        "reviewer_name": None,
        "review_note": req.admin_note,
        "reviewed_at": req.reviewed_at,
    }


def _load_for_review(
    db: Session,
    correction_id: int,
) -> tuple[PriceCorrectionRequest, PriceEntry]:
    """
    Lock the correction request and its price entry while an admin
    reviews it. This prevents two admins from deciding the same request.
    """

    req = db.scalar(
        select(PriceCorrectionRequest)
        .where(PriceCorrectionRequest.id == correction_id)
        .with_for_update()
    )

    if req is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Correction request not found",
        )

    entry = db.scalar(
        select(PriceEntry)
        .where(PriceEntry.id == req.entry_id)
        .with_for_update()
    )

    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="The price entry no longer exists",
        )

    if req.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"This request was already {req.status}",
        )

    return req, entry


# =========================================================
# USER SIDE
# =========================================================

@router.post(
    "/entries/{entry_id}/corrections",
    response_model=CorrectionResponse,
    status_code=status.HTTP_201_CREATED,
)
def request_correction(
    entry_id: int,
    payload: CorrectionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Allow an employee to request a correction to their own price entry.
    The current price is not changed until an administrator approves it.
    """

    # Lock the entry while checking for an existing pending request.
    entry = db.scalar(
        select(PriceEntry)
        .where(PriceEntry.id == entry_id)
        .with_for_update()
    )

    # Do not reveal whether another employee's entry exists.
    if entry is None or entry.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Price entry not found",
        )

    if payload.proposed_price == entry.price:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The proposed price is the same as the current price",
        )

    # Only one pending correction is allowed per entry.
    pending = db.scalar(
        select(PriceCorrectionRequest.id).where(
            PriceCorrectionRequest.entry_id == entry.id,
            PriceCorrectionRequest.status == "pending",
        )
    )

    if pending is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This entry already has a pending correction request",
        )

    req = PriceCorrectionRequest(
        entry_id=entry.id,
        user_id=current_user.id,
        submitter_name=current_user.full_name or current_user.username,
        original_price=entry.price,
        original_notes=entry.notes,
        proposed_price=payload.proposed_price,
        proposed_notes=None,
        reason=payload.reason,
        status="pending",
        created_at=datetime.now(timezone.utc),
    )

    try:
        db.add(req)
        db.commit()
        db.refresh(req)
    except Exception:
        db.rollback()
        raise

    return _to_response(req, entry)


@router.get(
    "/corrections/mine",
    response_model=list[CorrectionResponse],
)
def list_my_corrections(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the logged-in employee's correction requests."""

    rows = db.execute(
        select(PriceCorrectionRequest, PriceEntry)
        .join(
            PriceEntry,
            PriceEntry.id == PriceCorrectionRequest.entry_id,
        )
        .where(
            PriceCorrectionRequest.user_id == current_user.id
        )
        .order_by(
            PriceCorrectionRequest.created_at.desc(),
            PriceCorrectionRequest.id.desc(),
        )
    ).all()

    return [
        _to_response(req, entry)
        for req, entry in rows
    ]


# =========================================================
# ADMIN SIDE
# =========================================================

@router.get(
    "/admin/corrections",
    response_model=list[CorrectionResponse],
)
def list_corrections(
    status_filter: str | None = Query(default=None, alias="status"),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Allow an administrator to view all correction requests."""

    if status_filter is not None and status_filter not in VALID_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="status must be pending, approved or rejected",
        )

    stmt = (
        select(PriceCorrectionRequest, PriceEntry)
        .join(
            PriceEntry,
            PriceEntry.id == PriceCorrectionRequest.entry_id,
        )
        .order_by(
            PriceCorrectionRequest.created_at.desc(),
            PriceCorrectionRequest.id.desc(),
        )
    )

    if status_filter:
        stmt = stmt.where(
            PriceCorrectionRequest.status == status_filter
        )

    rows = db.execute(stmt).all()

    return [
        _to_response(req, entry)
        for req, entry in rows
    ]


@router.post(
    "/admin/corrections/{correction_id}/approve",
    response_model=CorrectionResponse,
)
def approve_correction(
    correction_id: int,
    payload: CorrectionReview | None = None,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Approve a correction.

    The proposed price becomes the current price.
    The original price remains stored in the correction request.
    """

    req, entry = _load_for_review(db, correction_id)

    now = datetime.now(timezone.utc)

    # Update the actual PriceEntry model fields.
    entry.price = req.proposed_price
    entry.last_updated_at = now
    entry.is_updated = True

    # Update the actual correction request model fields.
    req.status = "approved"
    req.reviewed_by = admin.id
    req.admin_note = payload.review_note if payload else None
    req.reviewed_at = now

    try:
        db.commit()
        db.refresh(req)
        db.refresh(entry)
    except Exception:
        db.rollback()
        raise

    return _to_response(req, entry)


@router.post(
    "/admin/corrections/{correction_id}/reject",
    response_model=CorrectionResponse,
)
def reject_correction(
    correction_id: int,
    payload: CorrectionReview,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Reject a correction without changing the original price entry."""

    if not payload.review_note or len(payload.review_note) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please give a reason for rejecting this request",
        )

    req, entry = _load_for_review(db, correction_id)

    req.status = "rejected"
    req.reviewed_by = admin.id
    req.admin_note = payload.review_note
    req.reviewed_at = datetime.now(timezone.utc)

    try:
        db.commit()
        db.refresh(req)
    except Exception:
        db.rollback()
        raise

    return _to_response(req, entry)
