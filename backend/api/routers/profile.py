from fastapi import APIRouter, Depends

from core.models import StepEntry

from ..schemas import MetricsIn, ProfileIn, ProfileOut
from ..security import get_current_user
from ..services import calculations as calc

router = APIRouter(prefix="/profile", tags=["Profile"])


def profile_out(user) -> ProfileOut:
    p = user.profile
    b = bm = td = None
    cat = None
    if p.height_cm and p.weight_kg:
        b = calc.bmi(p.height_cm, p.weight_kg)
        cat = calc.bmi_category(b)
        if p.age and p.sex:
            bm = calc.bmr(p.height_cm, p.weight_kg, p.age, p.sex)
            td = calc.tdee(bm, p.activity_level)
    return ProfileOut(
        username="Guest" if p.is_guest else user.username,
        is_guest=p.is_guest,
        full_name=p.full_name,
        height_cm=p.height_cm,
        weight_kg=p.weight_kg,
        age=p.age,
        sex=p.sex,
        activity_level=p.activity_level,
        daily_step_goal=p.daily_step_goal,
        bmi=b,
        bmi_category=cat,
        bmr=bm,
        tdee=td,
    )


@router.get("", response_model=ProfileOut)
def get_profile(user=Depends(get_current_user)):
    return profile_out(user)


@router.put("", response_model=ProfileOut)
def update_profile(data: ProfileIn, user=Depends(get_current_user)):
    p = user.profile
    body_changed = False
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is None:
            continue
        if field in ("height_cm", "weight_kg") and getattr(p, field) != value:
            body_changed = True
        setattr(p, field, value)
    p.save()
    if body_changed:
        # Keep stored calorie values consistent with the new body metrics
        for e in StepEntry.objects.filter(user=user):
            e.distance_km = calc.steps_to_distance_km(e.steps, p.height_cm)
            e.calories = calc.steps_to_calories(e.steps, p.weight_kg, p.height_cm)
            e.save(update_fields=["distance_km", "calories"])
    return profile_out(user)


@router.post("/metrics")
def compute_metrics(data: MetricsIn):
    """Public calculator: BMI, BMR, TDEE and daily calorie target."""
    return calc.full_metrics(**data.model_dump())
