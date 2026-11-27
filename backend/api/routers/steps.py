from datetime import date, timedelta

from django.db.models import Sum
from fastapi import APIRouter, Depends, HTTPException, Query

from core.models import StepEntry

from ..schemas import CaloriePreview, StepIn, StepOut, StepSummary
from ..security import get_current_user
from ..services import calculations as calc

router = APIRouter(prefix="/steps", tags=["Steps"])


def step_out(e: StepEntry) -> StepOut:
    return StepOut(id=e.id, date=e.date, steps=e.steps, distance_km=e.distance_km, calories=e.calories, note=e.note)


@router.get("", response_model=list[StepOut])
def list_steps(days: int = Query(30, ge=1, le=365), user=Depends(get_current_user)):
    since = date.today() - timedelta(days=days - 1)
    return [step_out(e) for e in StepEntry.objects.filter(user=user, date__gte=since)]


@router.post("", response_model=StepOut)
def save_steps(data: StepIn, user=Depends(get_current_user)):
    """Create or replace the step count for a given day."""
    if data.date > date.today():
        raise HTTPException(400, "You cannot log steps for a future date.")
    p = user.profile
    entry, _ = StepEntry.objects.update_or_create(
        user=user,
        date=data.date,
        defaults={
            "steps": data.steps,
            "note": data.note,
            "distance_km": calc.steps_to_distance_km(data.steps, p.height_cm),
            "calories": calc.steps_to_calories(data.steps, p.weight_kg, p.height_cm),
        },
    )
    return step_out(entry)


@router.delete("/{entry_id}", status_code=204)
def delete_steps(entry_id: int, user=Depends(get_current_user)):
    deleted, _ = StepEntry.objects.filter(user=user, id=entry_id).delete()
    if not deleted:
        raise HTTPException(404, "Entry not found.")


@router.get("/preview", response_model=CaloriePreview)
def preview(steps: int = Query(ge=0, le=150000), user=Depends(get_current_user)):
    p = user.profile
    return CaloriePreview(
        steps=steps,
        distance_km=calc.steps_to_distance_km(steps, p.height_cm),
        calories=calc.steps_to_calories(steps, p.weight_kg, p.height_cm),
    )


@router.get("/summary", response_model=StepSummary)
def summary(user=Depends(get_current_user)):
    today = date.today()
    goal = user.profile.daily_step_goal
    qs = StepEntry.objects.filter(user=user)
    by_date = {e.date: e for e in qs.filter(date__gte=today - timedelta(days=6))}
    today_e = by_date.get(today)

    last7 = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        e = by_date.get(d)
        last7.append({
            "date": d.isoformat(),
            "label": d.strftime("%a"),
            "steps": e.steps if e else 0,
            "calories": e.calories if e else 0,
        })

    week = qs.filter(date__gte=today - timedelta(days=6)).aggregate(s=Sum("steps"), c=Sum("calories"))
    total = qs.count()
    all_steps = qs.aggregate(s=Sum("steps"))["s"] or 0
    best = qs.order_by("-steps").first()

    streak = 0
    dates = set(qs.filter(steps__gte=goal).values_list("date", flat=True))
    d = today if today in dates else today - timedelta(days=1)
    while d in dates:
        streak += 1
        d -= timedelta(days=1)

    today_steps = today_e.steps if today_e else 0
    return StepSummary(
        today_steps=today_steps,
        today_calories=today_e.calories if today_e else 0,
        today_distance_km=today_e.distance_km if today_e else 0,
        daily_goal=goal,
        goal_progress=round(min(today_steps / goal, 1.0) * 100, 1) if goal else 0,
        week_steps=week["s"] or 0,
        week_calories=round(week["c"] or 0, 1),
        avg_daily_steps=round(all_steps / total) if total else 0,
        total_entries=total,
        best_day=step_out(best) if best else None,
        streak_days=streak,
        last_7_days=last7,
    )
