from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.db.session import get_db
from app.models.user import User
from app.models.user_session import UserSession
from app.models.price_entry import PriceEntry
from app.models.correction_request import PriceCorrectionRequest
from app.schemas.price_entry import PriceEntryResponse, PriceCorrectionDecision
from app.schemas.auth import AdminUserResponse
from app.services.auth import approve_user, delete_user, get_all_users
from app.services.notifications import notify_user

from app.models.customer import Customer
from app.models.customer_correction_request import CustomerCorrectionRequest

from app.schemas.customer import CustomerCorrectionDecision
router = APIRouter(prefix="/admin", tags=["Administration"])


# ==========================================================
# USER MANAGEMENT
# ==========================================================

@router.get("/users", response_model=list[AdminUserResponse])
def list_users(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return all registered users to an authenticated administrator."""

    users = get_all_users(db)

    return [
        {
            "id": user.id,
            "username": user.username,
            "full_name": user.full_name,
            "email": user.email,
            "phone": user.phone,
            "role": user.role.name if user.role else None,
            "status": user.status,
            "email_verified": user.email_verified,
            "mfa_enabled": user.mfa_enabled,
            "created_at": user.created_at,
            "approved_at": user.approved_at,
            "approved_by": user.approved_by,
        }
        for user in users
    ]


@router.post("/users/{user_id}/approve")
def approve_registered_user(
    user_id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Approve a registered user."""

    try:
        user = approve_user(
            db=db,
            user_id=user_id,
            admin_user_id=current_admin.id,
        )

    except ValueError as exc:
        message = str(exc)

        code = (
            status.HTTP_404_NOT_FOUND
            if message.lower() == "user not found"
            else status.HTTP_400_BAD_REQUEST
        )

        raise HTTPException(
            status_code=code,
            detail=message,
        ) from exc

    return {
        "message": "User approved successfully",
        "user_id": user.id,
        "username": user.username,
        "status": user.status,
        "approved_at": user.approved_at,
        "approved_by": user.approved_by,
    }


@router.delete("/users/{user_id}")
def remove_registered_user(
    user_id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Remove an account while preserving historical price entries."""

    try:
        deleted_user = delete_user(
            db=db,
            user_id=user_id,
            admin_user_id=current_admin.id,
        )

    except ValueError as exc:
        message = str(exc)

        code = (
            status.HTTP_404_NOT_FOUND
            if message.lower() == "user not found"
            else status.HTTP_400_BAD_REQUEST
        )

        raise HTTPException(
            status_code=code,
            detail=message,
        ) from exc

    return {
        "message": "User removed successfully; historical price entries were retained",
        "user_id": deleted_user.id,
    }


# ==========================================================
# PRICE ENTRY MANAGEMENT
# ==========================================================

@router.get("/entries/summary")
def get_entry_summary(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return the real number of saved price entries."""

    total = db.scalar(
        select(func.count(PriceEntry.id))
    ) or 0

    return {
        "total_entries": total,
    }


@router.get("/entries", response_model=list[PriceEntryResponse])
def list_all_entries(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return all price entries, including historical entries."""

    statement = (
        select(PriceEntry)
        .order_by(
            PriceEntry.created_at.desc(),
            PriceEntry.id.desc(),
        )
    )

    return list(db.scalars(statement).all())


# ==========================================================
# PRICE ANALYTICS
# ==========================================================

@router.get("/analytics")
def get_price_analytics(
    start_date: date | None = None,
    end_date: date | None = None,
    vegetable: str | None = None,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Return filtered price analytics.

    The price difference is calculated using the latest two
    available recorded dates across the complete price history.

    Formula:
        Latest daily average - Previous available daily average

    The price difference is independent of the selected
    analytics date range.
    """

    # ------------------------------------------------------
    # 1. Validate the selected date range
    # ------------------------------------------------------

    if start_date and end_date and start_date > end_date:
        raise HTTPException(
            status_code=422,
            detail="Start date cannot be after end date",
        )

    # ------------------------------------------------------
    # 2. Apply existing analytics filters
    # ------------------------------------------------------

    conditions = []

    if start_date:
        conditions.append(
            PriceEntry.entry_date >= start_date
        )

    if end_date:
        conditions.append(
            PriceEntry.entry_date <= end_date
        )

    if vegetable and vegetable.strip():
        conditions.append(
            func.lower(PriceEntry.vegetable)
            == vegetable.strip().lower()
        )

    statement = (
        select(PriceEntry)
        .where(and_(*conditions))
        .order_by(
            PriceEntry.entry_date.asc(),
            PriceEntry.created_at.asc(),
        )
    )

    entries = list(db.scalars(statement).all())

    prices = [
        float(entry.price)
        for entry in entries
    ]

    # ------------------------------------------------------
    # 3. Calculate existing summary statistics
    # ------------------------------------------------------

    summary = {
        "total_entries": len(entries),

        "average_price": round(
            sum(prices) / len(prices), 2
        ) if prices else 0,

        "minimum_price": round(
            min(prices), 2
        ) if prices else 0,

        "maximum_price": round(
            max(prices), 2
        ) if prices else 0,
    }

    # ------------------------------------------------------
    # 4. Group filtered entries by vegetable and unit
    # ------------------------------------------------------

    grouped = {}

    for entry in entries:

        key = (
            entry.vegetable,
            entry.unit,
        )

        if key not in grouped:
            grouped[key] = []

        grouped[key].append({
            "date": entry.entry_date.isoformat(),
            "price": float(entry.price),
            "created_at": entry.created_at.isoformat(),
        })

    # ------------------------------------------------------
    # 5. Fetch daily averages from ALL historical records
    # ------------------------------------------------------

    # Important:
    # Do not apply start_date or end_date here.
    # The latest price difference must use the complete
    # historical dataset, regardless of dashboard filters.

    historical_conditions = []

    if vegetable and vegetable.strip():
        historical_conditions.append(
            func.lower(PriceEntry.vegetable)
            == vegetable.strip().lower()
        )

    historical_statement = (
        select(
            PriceEntry.vegetable,
            PriceEntry.unit,
            PriceEntry.entry_date,
            func.avg(PriceEntry.price).label("average_price"),
        )
        .where(*historical_conditions)
        .group_by(
            PriceEntry.vegetable,
            PriceEntry.unit,
            PriceEntry.entry_date,
        )
        .order_by(
            PriceEntry.vegetable.asc(),
            PriceEntry.unit.asc(),
            PriceEntry.entry_date.asc(),
        )
    )

    historical_rows = db.execute(
        historical_statement
    ).all()

    # ------------------------------------------------------
    # 6. Group historical daily averages
    # ------------------------------------------------------

    historical_prices = {}

    for row in historical_rows:

        key = (
            row.vegetable,
            row.unit,
        )

        if key not in historical_prices:
            historical_prices[key] = []

        historical_prices[key].append({
            "date": row.entry_date,
            "average_price": float(row.average_price),
        })

    # ------------------------------------------------------
    # 7. Calculate the latest historical price difference
    # ------------------------------------------------------

    latest_price_differences = {}

    for key, daily_values in historical_prices.items():

        # Sort by date, oldest to newest.
        daily_values.sort(
            key=lambda item: item["date"]
        )

        # At least two distinct recorded dates are required.
        if len(daily_values) >= 2:

            latest_average = daily_values[-1]["average_price"]

            previous_average = daily_values[-2]["average_price"]

            latest_price_differences[key] = round(
                latest_average - previous_average,
                2,
            )

        else:
            latest_price_differences[key] = None

    # ------------------------------------------------------
    # 8. Build vegetable comparison results
    # ------------------------------------------------------

    comparisons = []

    for (name, unit), observations in sorted(grouped.items()):

        values = [
            item["price"]
            for item in observations
        ]

        # Retrieve the latest historical difference for
        # this exact vegetable and configured unit.
        price_difference = latest_price_differences.get(
            (name, unit)
        )

        comparisons.append({
            "vegetable": name,
            "unit": unit,

            "entry_count": len(values),

            "average_price": round(
                sum(values) / len(values), 2
            ),

            "minimum_price": round(
                min(values), 2
            ),

            "maximum_price": round(
                max(values), 2
            ),

            # Latest historical price difference
            "price_difference": price_difference,

            "observations": observations,
        })

    # ------------------------------------------------------
    # 9. Return analytics response
    # ------------------------------------------------------

    return {
        "summary": summary,

        "comparisons": comparisons,

        "entries": [
            {
                "id": entry.id,
                "vegetable": entry.vegetable,
                "price": float(entry.price),
                "unit": entry.unit,
                "entry_date": entry.entry_date.isoformat(),
                "created_at": entry.created_at.isoformat(),
                "submitter_name": entry.submitter_name,
                "notes": entry.notes,
            }
            for entry in entries
        ],
    }


# ==========================================================
# USER PRICE ENTRY HISTORY
# ==========================================================

@router.get(
    "/users/{user_id}/entries",
    response_model=list[PriceEntryResponse],
)
def get_user_entries(
    user_id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return entries currently associated with one user account."""

    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    statement = (
        select(PriceEntry)
        .where(PriceEntry.user_id == user_id)
        .order_by(
            PriceEntry.entry_date.desc(),
            PriceEntry.created_at.desc(),
        )
    )

    return list(db.scalars(statement).all())


# ==========================================================
# PRICE CORRECTION REQUESTS
# ==========================================================

def _admin_correction_payload(
    request: PriceCorrectionRequest,
    entry: PriceEntry,
) -> dict:

    return {
        "id": request.id,
        "entry_id": request.entry_id,
        "user_id": request.user_id,
        "submitter_name": request.submitter_name,
        "vegetable": entry.vegetable,
        "unit": entry.unit,
        "original_price": request.original_price,
        "original_notes": request.original_notes,
        "proposed_price": request.proposed_price,
        "proposed_notes": request.proposed_notes,
        "reason": request.reason,
        "status": request.status,
        "admin_note": request.admin_note,
        "reviewed_by": request.reviewed_by,
        "reviewed_at": request.reviewed_at,
        "created_at": request.created_at,
    }


@router.get("/correction-requests")
def list_correction_requests(
    request_status: str | None = None,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """List correction requests for administrator review."""

    if request_status is not None and request_status not in {
        "pending",
        "approved",
        "rejected",
    }:
        raise HTTPException(
            status_code=422,
            detail="Status must be pending, approved, or rejected",
        )

    statement = (
        select(
            PriceCorrectionRequest,
            PriceEntry,
        )
        .join(
            PriceEntry,
            PriceEntry.id == PriceCorrectionRequest.entry_id,
        )
        .order_by(
            PriceCorrectionRequest.created_at.desc(),
            PriceCorrectionRequest.id.desc(),
        )
    )

    if request_status:
        statement = statement.where(
            PriceCorrectionRequest.status == request_status
        )

    rows = db.execute(statement).all()

    return [
        _admin_correction_payload(request, entry)
        for request, entry in rows
    ]


@router.patch("/correction-requests/{request_id}/decision")
def decide_correction_request(
    request_id: int,
    payload: PriceCorrectionDecision,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Approve or reject a pending correction."""

    correction = db.get(
        PriceCorrectionRequest,
        request_id,
    )

    if correction is None:
        raise HTTPException(
            status_code=404,
            detail="Correction request not found",
        )

    if correction.status != "pending":
        raise HTTPException(
            status_code=409,
            detail="This correction request has already been reviewed",
        )

    entry = db.get(
        PriceEntry,
        correction.entry_id,
    )

    if entry is None:
        raise HTTPException(
            status_code=409,
            detail="The original price entry no longer exists",
        )

    if payload.decision == "approved":

        entry.price = correction.proposed_price
        entry.notes = correction.proposed_notes
        entry.last_updated_at = datetime.now(timezone.utc)
        entry.is_updated = True

    correction.status = payload.decision

    correction.admin_note = (
        (payload.admin_note or "").strip() or None
    )

    correction.reviewed_by = current_admin.id
    correction.reviewed_at = datetime.now(timezone.utc)

    if correction.user_id:

        notify_user(
            db,
            correction.user_id,
            f"Price correction {payload.decision}",
            (
                f"Your correction request for {entry.vegetable} "
                f"was {payload.decision} by the administrator."
                + (
                    f" Note: {correction.admin_note}"
                    if correction.admin_note
                    else ""
                )
            ),
            "correction",
        )

    db.commit()

    db.refresh(correction)
    db.refresh(entry)

    return {
        "message": f"Correction request {payload.decision}",

        "request": _admin_correction_payload(
            correction,
            entry,
        ),

        "entry": {
            "id": entry.id,
            "vegetable": entry.vegetable,
            "price": entry.price,
            "unit": entry.unit,
            "notes": entry.notes,
            "created_at": entry.created_at,
            "last_updated_at": entry.last_updated_at,
            "is_updated": entry.is_updated,
        },
    }


# ==========================================================
# CUSTOMER CORRECTION REQUESTS
# ==========================================================

def _admin_customer_correction_payload(
    correction: CustomerCorrectionRequest,
    customer: Customer,
    submitter: User,
) -> dict:
    """Build the Admin response for a customer correction request."""

    return {
        "id": correction.id,
        "customer_id": correction.customer_id,
        "user_id": correction.user_id,

        "submitter_name": submitter.full_name or submitter.username,
        "submitter_email": submitter.email,

        "customer_name": customer.contact_name,
        "organization": customer.organization,

        "original_details": correction.original_details,
        "proposed_details": correction.proposed_details,

        "reason": correction.reason,
        "status": correction.status,
        "admin_note": correction.admin_note,

        "reviewed_by": correction.reviewed_by,
        "reviewed_at": correction.reviewed_at,
        "created_at": correction.created_at,
    }


@router.get("/customer-correction-requests")
def list_customer_correction_requests(
    request_status: str | None = None,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """List customer correction requests for Admin review."""

    allowed_statuses = {
        "pending",
        "approved",
        "rejected",
    }

    if request_status is not None and request_status not in allowed_statuses:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Status must be pending, approved, or rejected",
        )

    statement = (
        select(
            CustomerCorrectionRequest,
            Customer,
            User,
        )
        .join(
            Customer,
            Customer.id == CustomerCorrectionRequest.customer_id,
        )
        .join(
            User,
            User.id == CustomerCorrectionRequest.user_id,
        )
        .order_by(
            CustomerCorrectionRequest.created_at.desc(),
            CustomerCorrectionRequest.id.desc(),
        )
    )

    if request_status:
        statement = statement.where(
            CustomerCorrectionRequest.status == request_status
        )

    rows = db.execute(statement).all()

    return [
        _admin_customer_correction_payload(
            correction,
            customer,
            submitter,
        )
        for correction, customer, submitter in rows
    ]


@router.patch(
    "/customer-correction-requests/{request_id}/decision"
)
def decide_customer_correction_request(
    request_id: int,
    payload: CustomerCorrectionDecision,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """
    Approve or reject a customer correction request.

    Approval updates only the Customer record associated
    with this request. Rejection leaves it unchanged.
    """

    correction = db.get(
        CustomerCorrectionRequest,
        request_id,
    )

    if correction is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer correction request not found",
        )

    if correction.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This customer correction request has already been reviewed",
        )

    customer = db.get(
        Customer,
        correction.customer_id,
    )

    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The original customer record no longer exists",
        )

    submitter = db.get(
        User,
        correction.user_id,
    )

    if submitter is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The user who submitted this request no longer exists",
        )

    # ------------------------------------------------------
    # 1. Update the original Customer record only on approval
    # ------------------------------------------------------

    if payload.decision == "approved":

        proposed = correction.proposed_details

        editable_fields = {
            "contact_name",
            "organization",
            "customer_type",
            "phone",
            "email",
            "designation",
            "country",
            "state",
            "city",
            "locality",
            "street_address",
            "postal_code",
            "latitude",
            "longitude",
            "vegetables",
            "expected_quantity",
            "purchasing_frequency",
            "delivery_instructions",
            "additional_notes",
        }

        for field in editable_fields:
            if field in proposed:
                setattr(customer, field, proposed[field])

    # ------------------------------------------------------
    # 2. Record the Admin decision
    # ------------------------------------------------------

    correction.status = payload.decision

    correction.admin_note = (
        (payload.admin_note or "").strip() or None
    )

    correction.reviewed_by = current_admin.id
    correction.reviewed_at = datetime.now(timezone.utc)

    try:
        db.commit()
        db.refresh(correction)
        db.refresh(customer)

    except Exception:
        db.rollback()
        raise

    # ------------------------------------------------------
    # 3. Notify the user after the decision is saved
    # ------------------------------------------------------

    try:
        note_text = (
            f" Admin note: {correction.admin_note}"
            if correction.admin_note
            else ""
        )

        notify_user(
            db,
            correction.user_id,
            f"Customer correction {payload.decision}",
            (
                f"Your correction request for "
                f"{customer.organization} was "
                f"{payload.decision} by the administrator."
                f"{note_text}"
            ),
            "customer_correction",
        )

        db.commit()

    except Exception:
        db.rollback()
        # The Admin decision remains saved even if notification fails.

    return {
        "message": (
            f"Customer correction request {payload.decision}"
        ),
        "request": _admin_customer_correction_payload(
            correction,
            customer,
            submitter,
        ),
    }

# ==========================================================
# ONLINE USERS
# ==========================================================

@router.get("/users/online-count")
def get_online_users_count(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Count distinct users with at least one recently active session."""

    now = datetime.now(timezone.utc)

    online_threshold = now - timedelta(minutes=2)

    statement = (
        select(
            func.count(
                func.distinct(UserSession.user_id)
            )
        )
        .where(
            UserSession.user_id != current_admin.id,
            UserSession.revoked_at.is_(None),
            UserSession.expires_at > now,
            UserSession.last_seen_at >= online_threshold,
        )
    )

    online_count = db.scalar(statement) or 0

    return {
        "online_users": online_count,
    }
