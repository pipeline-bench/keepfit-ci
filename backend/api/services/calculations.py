"""Health formulas used across Keep Fit.

All formulas are standard estimates and are not medical advice.
"""

DEFAULT_HEIGHT_CM = 170.0
DEFAULT_WEIGHT_KG = 70.0

ACTIVITY_FACTORS = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "extra": 1.9,
}

GOAL_ADJUSTMENT = {"lose": -500, "maintain": 0, "gain": 400}

# Share of daily calories per meal
MEAL_SPLIT = {"breakfast": 0.30, "lunch": 0.40, "dinner": 0.30}

# Share of calories from each macro (protein/carbs/fat)
MACRO_SPLIT = {
    "lose": (0.30, 0.40, 0.30),
    "maintain": (0.25, 0.45, 0.30),
    "gain": (0.25, 0.50, 0.25),
}


def stride_length_m(height_cm: float | None) -> float:
    """Average walking stride is ~41.5% of body height."""
    return (height_cm or DEFAULT_HEIGHT_CM) * 0.415 / 100


def steps_to_distance_km(steps: int, height_cm: float | None) -> float:
    return round(steps * stride_length_m(height_cm) / 1000, 2)


def steps_to_calories(steps: int, weight_kg: float | None, height_cm: float | None) -> float:
    """Walking burns roughly 0.57 kcal per kg of body weight per km."""
    distance = steps * stride_length_m(height_cm) / 1000
    return round(distance * (weight_kg or DEFAULT_WEIGHT_KG) * 0.57, 1)


def bmi(height_cm: float, weight_kg: float) -> float:
    m = height_cm / 100
    return round(weight_kg / (m * m), 1)


def bmi_category(value: float) -> str:
    if value < 18.5:
        return "Underweight"
    if value < 25:
        return "Normal weight"
    if value < 30:
        return "Overweight"
    return "Obese"


def bmr(height_cm: float, weight_kg: float, age: int, sex: str) -> float:
    """Mifflin-St Jeor equation."""
    base = 10 * weight_kg + 6.25 * height_cm - 5 * age
    return round(base + (5 if sex == "male" else -161))


def tdee(bmr_value: float, activity_level: str) -> float:
    return round(bmr_value * ACTIVITY_FACTORS.get(activity_level, 1.375))


def target_calories(tdee_value: float, goal: str, sex: str) -> float:
    target = tdee_value + GOAL_ADJUSTMENT.get(goal, 0)
    floor = 1500 if sex == "male" else 1200  # never go below a safe minimum
    return float(max(round(target / 10) * 10, floor))


def macro_targets(calories: float, goal: str) -> dict:
    p, c, f = MACRO_SPLIT.get(goal, MACRO_SPLIT["maintain"])
    return {
        "protein_g": round(calories * p / 4),
        "carbs_g": round(calories * c / 4),
        "fat_g": round(calories * f / 9),
    }


def full_metrics(height_cm, weight_kg, age, sex, activity_level, goal) -> dict:
    b = bmi(height_cm, weight_kg)
    r = bmr(height_cm, weight_kg, age, sex)
    t = tdee(r, activity_level)
    target = target_calories(t, goal, sex)
    return {
        "bmi": b,
        "bmi_category": bmi_category(b),
        "bmr": r,
        "tdee": t,
        "target_calories": target,
        "macro_targets": macro_targets(target, goal),
        "meal_split": {k: round(target * v) for k, v in MEAL_SPLIT.items()},
    }
