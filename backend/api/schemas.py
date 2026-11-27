from datetime import date as Date
from typing import Literal

from pydantic import BaseModel, Field, field_validator

SexT = Literal["male", "female"]
ActivityT = Literal["sedentary", "light", "moderate", "active", "extra"]
GoalT = Literal["lose", "maintain", "gain"]
MealTypeT = Literal["breakfast", "lunch", "dinner"]


# ---------- Auth ----------
class RegisterIn(BaseModel):
    username: str = Field(min_length=3, max_length=150)
    email: str = Field(default="", max_length=150)
    password: str = Field(min_length=6, max_length=128)
    full_name: str = Field(default="", max_length=120)

    @field_validator("username")
    @classmethod
    def clean_username(cls, v: str) -> str:
        v = v.strip()
        # Same rules as Django: letters, digits and @ . + - _  (so an email address works too)
        allowed = set("@.+-_")
        if not v or not all(ch.isalnum() or ch in allowed for ch in v):
            raise ValueError("Username may contain only letters, numbers and @ . + - _ (no spaces)")
        return v

    @field_validator("email")
    @classmethod
    def clean_email(cls, v: str) -> str:
        v = v.strip()
        if v and ("@" not in v or " " in v):
            raise ValueError("Please enter a valid email address")
        return v


class LoginIn(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    is_guest: bool


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Profile ----------
class ProfileIn(BaseModel):
    full_name: str | None = Field(default=None, max_length=120)
    height_cm: float | None = Field(default=None, ge=80, le=250)
    weight_kg: float | None = Field(default=None, ge=25, le=350)
    age: int | None = Field(default=None, ge=10, le=110)
    sex: SexT | None = None
    activity_level: ActivityT | None = None
    daily_step_goal: int | None = Field(default=None, ge=500, le=100000)


class ProfileOut(BaseModel):
    username: str
    is_guest: bool
    full_name: str
    height_cm: float | None
    weight_kg: float | None
    age: int | None
    sex: str
    activity_level: str
    daily_step_goal: int
    bmi: float | None
    bmi_category: str | None
    bmr: float | None
    tdee: float | None


# ---------- Steps ----------
class StepIn(BaseModel):
    date: Date
    steps: int = Field(ge=0, le=150000)
    note: str = Field(default="", max_length=200)


class StepOut(BaseModel):
    id: int
    date: Date
    steps: int
    distance_km: float
    calories: float
    note: str


class StepSummary(BaseModel):
    today_steps: int
    today_calories: float
    today_distance_km: float
    daily_goal: int
    goal_progress: float
    week_steps: int
    week_calories: float
    avg_daily_steps: int
    total_entries: int
    best_day: StepOut | None
    streak_days: int
    last_7_days: list[dict]


class CaloriePreview(BaseModel):
    steps: int
    distance_km: float
    calories: float


# ---------- Diet ----------
class MealIn(BaseModel):
    day_number: int = Field(ge=1, le=31)
    meal_type: MealTypeT
    name: str = Field(min_length=1, max_length=150)
    items: str = ""
    calories: float = Field(default=0, ge=0, le=5000)
    protein_g: float = Field(default=0, ge=0, le=500)
    carbs_g: float = Field(default=0, ge=0, le=800)
    fat_g: float = Field(default=0, ge=0, le=400)


class MealUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    items: str | None = None
    calories: float | None = Field(default=None, ge=0, le=5000)
    protein_g: float | None = Field(default=None, ge=0, le=500)
    carbs_g: float | None = Field(default=None, ge=0, le=800)
    fat_g: float | None = Field(default=None, ge=0, le=400)
    completed: bool | None = None


class MealOut(MealIn):
    id: int
    completed: bool


class DietPlanIn(BaseModel):
    title: str = Field(default="", max_length=150)
    person_name: str = Field(default="", max_length=120)
    height_cm: float = Field(ge=80, le=250)
    weight_kg: float = Field(ge=25, le=350)
    age: int = Field(ge=10, le=110)
    sex: SexT
    activity_level: ActivityT = "light"
    goal: GoalT = "maintain"
    days: int = Field(default=7, ge=1, le=21)
    notes: str = ""
    mode: Literal["auto", "manual"] = "auto"
    vegetarian: bool = False


class DietPlanUpdate(BaseModel):
    title: str | None = Field(default=None, max_length=150)
    person_name: str | None = Field(default=None, max_length=120)
    notes: str | None = None


class DietPlanSummary(BaseModel):
    id: int
    title: str
    person_name: str
    goal: str
    target_calories: float
    bmi: float
    days: int
    created_at: str
    meal_count: int


class DietPlanOut(BaseModel):
    id: int
    title: str
    person_name: str
    height_cm: float
    weight_kg: float
    age: int
    sex: str
    activity_level: str
    goal: str
    bmi: float
    bmi_category: str
    bmr: float
    tdee: float
    target_calories: float
    macro_targets: dict
    meal_split: dict
    days: int
    notes: str
    created_at: str
    meals: list[MealOut]


class MetricsIn(BaseModel):
    height_cm: float = Field(ge=80, le=250)
    weight_kg: float = Field(ge=25, le=350)
    age: int = Field(ge=10, le=110)
    sex: SexT
    activity_level: ActivityT = "light"
    goal: GoalT = "maintain"
