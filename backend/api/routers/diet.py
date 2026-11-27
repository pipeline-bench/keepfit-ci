from django.db import transaction
from fastapi import APIRouter, Depends, HTTPException

from core.models import DietPlan, Meal

from ..schemas import (
    DietPlanIn,
    DietPlanOut,
    DietPlanSummary,
    DietPlanUpdate,
    MealIn,
    MealOut,
    MealUpdate,
)
from ..security import get_current_user
from ..services import calculations as calc
from ..services.diet_generator import generate_meals

router = APIRouter(prefix="/diet-plans", tags=["Diet plans"])

MEAL_ORDER = {"breakfast": 0, "lunch": 1, "dinner": 2}


def meal_out(m: Meal) -> MealOut:
    return MealOut(
        id=m.id, day_number=m.day_number, meal_type=m.meal_type, name=m.name, items=m.items,
        calories=m.calories, protein_g=m.protein_g, carbs_g=m.carbs_g, fat_g=m.fat_g, completed=m.completed,
    )


def plan_out(p: DietPlan) -> DietPlanOut:
    meals = sorted(p.meals.all(), key=lambda m: (m.day_number, MEAL_ORDER.get(m.meal_type, 9)))
    return DietPlanOut(
        id=p.id, title=p.title, person_name=p.person_name, height_cm=p.height_cm, weight_kg=p.weight_kg,
        age=p.age, sex=p.sex, activity_level=p.activity_level, goal=p.goal, bmi=p.bmi,
        bmi_category=calc.bmi_category(p.bmi), bmr=p.bmr, tdee=p.tdee, target_calories=p.target_calories,
        macro_targets=calc.macro_targets(p.target_calories, p.goal),
        meal_split={k: round(p.target_calories * v) for k, v in calc.MEAL_SPLIT.items()},
        days=p.days, notes=p.notes, created_at=p.created_at.isoformat(),
        meals=[meal_out(m) for m in meals],
    )


def get_plan(user, plan_id: int) -> DietPlan:
    try:
        return DietPlan.objects.prefetch_related("meals").get(id=plan_id, user=user)
    except DietPlan.DoesNotExist:
        raise HTTPException(404, "Diet plan not found.")


@router.get("", response_model=list[DietPlanSummary])
def list_plans(user=Depends(get_current_user)):
    return [
        DietPlanSummary(
            id=p.id, title=p.title, person_name=p.person_name, goal=p.goal,
            target_calories=p.target_calories, bmi=p.bmi, days=p.days,
            created_at=p.created_at.isoformat(), meal_count=p.meals.count(),
        )
        for p in DietPlan.objects.filter(user=user)
    ]


@router.post("", response_model=DietPlanOut, status_code=201)
def create_plan(data: DietPlanIn, user=Depends(get_current_user)):
    m = calc.full_metrics(data.height_cm, data.weight_kg, data.age, data.sex, data.activity_level, data.goal)
    goal_label = {"lose": "Weight Loss", "maintain": "Maintenance", "gain": "Weight Gain"}[data.goal]
    who = data.person_name.strip() or (user.profile.full_name if not user.profile.is_guest else "") or "My"
    title = data.title.strip() or (f"{who} {goal_label} Plan" if who == "My" else f"{who}'s {goal_label} Plan")
    with transaction.atomic():
        plan = DietPlan.objects.create(
            user=user, title=title, person_name=data.person_name.strip(), height_cm=data.height_cm,
            weight_kg=data.weight_kg, age=data.age, sex=data.sex, activity_level=data.activity_level,
            goal=data.goal, bmi=m["bmi"], bmr=m["bmr"], tdee=m["tdee"], target_calories=m["target_calories"],
            days=data.days, notes=data.notes,
        )
        if data.mode == "auto":
            seed = DietPlan.objects.filter(user=user).count()
            Meal.objects.bulk_create(
                Meal(plan=plan, **meal) for meal in generate_meals(m["target_calories"], data.days, data.vegetarian, seed)
            )
    return plan_out(get_plan(user, plan.id))


@router.get("/{plan_id}", response_model=DietPlanOut)
def read_plan(plan_id: int, user=Depends(get_current_user)):
    return plan_out(get_plan(user, plan_id))


@router.patch("/{plan_id}", response_model=DietPlanOut)
def update_plan(plan_id: int, data: DietPlanUpdate, user=Depends(get_current_user)):
    plan = get_plan(user, plan_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        if v is not None:
            setattr(plan, k, v)
    plan.save()
    return plan_out(get_plan(user, plan_id))


@router.delete("/{plan_id}", status_code=204)
def delete_plan(plan_id: int, user=Depends(get_current_user)):
    get_plan(user, plan_id).delete()


@router.post("/{plan_id}/meals", response_model=MealOut, status_code=201)
def add_meal(plan_id: int, data: MealIn, user=Depends(get_current_user)):
    plan = get_plan(user, plan_id)
    if data.day_number > plan.days:
        plan.days = data.day_number
        plan.save(update_fields=["days"])
    return meal_out(Meal.objects.create(plan=plan, **data.model_dump()))


@router.patch("/{plan_id}/meals/{meal_id}", response_model=MealOut)
def update_meal(plan_id: int, meal_id: int, data: MealUpdate, user=Depends(get_current_user)):
    plan = get_plan(user, plan_id)
    try:
        meal = plan.meals.get(id=meal_id)
    except Meal.DoesNotExist:
        raise HTTPException(404, "Meal not found.")
    for k, v in data.model_dump(exclude_unset=True).items():
        if v is not None:
            setattr(meal, k, v)
    meal.save()
    return meal_out(meal)


@router.delete("/{plan_id}/meals/{meal_id}", status_code=204)
def delete_meal(plan_id: int, meal_id: int, user=Depends(get_current_user)):
    plan = get_plan(user, plan_id)
    deleted, _ = plan.meals.filter(id=meal_id).delete()
    if not deleted:
        raise HTTPException(404, "Meal not found.")
