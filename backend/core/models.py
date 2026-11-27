from django.conf import settings
from django.db import models


class Sex(models.TextChoices):
    MALE = "male", "Male"
    FEMALE = "female", "Female"


class ActivityLevel(models.TextChoices):
    SEDENTARY = "sedentary", "Sedentary (little or no exercise)"
    LIGHT = "light", "Lightly active (1-3 days/week)"
    MODERATE = "moderate", "Moderately active (3-5 days/week)"
    ACTIVE = "active", "Very active (6-7 days/week)"
    EXTRA = "extra", "Extra active (physical job / athlete)"


class Goal(models.TextChoices):
    LOSE = "lose", "Lose weight"
    MAINTAIN = "maintain", "Maintain weight"
    GAIN = "gain", "Gain weight"


class MealType(models.TextChoices):
    BREAKFAST = "breakfast", "Breakfast"
    LUNCH = "lunch", "Lunch"
    DINNER = "dinner", "Dinner"


class Profile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    is_guest = models.BooleanField(default=False)
    full_name = models.CharField(max_length=120, blank=True)
    height_cm = models.FloatField(null=True, blank=True)
    weight_kg = models.FloatField(null=True, blank=True)
    age = models.PositiveIntegerField(null=True, blank=True)
    sex = models.CharField(max_length=10, choices=Sex.choices, blank=True)
    activity_level = models.CharField(max_length=12, choices=ActivityLevel.choices, default=ActivityLevel.LIGHT)
    daily_step_goal = models.PositiveIntegerField(default=10000)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username}{' (guest)' if self.is_guest else ''}"


class StepEntry(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="step_entries")
    date = models.DateField()
    steps = models.PositiveIntegerField()
    distance_km = models.FloatField(default=0)
    calories = models.FloatField(default=0)
    note = models.CharField(max_length=200, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date"]
        unique_together = ("user", "date")
        verbose_name_plural = "Step entries"

    def __str__(self):
        return f"{self.user.username} - {self.date}: {self.steps} steps"


class DietPlan(models.Model):
    """A diet program written for a person (the user themself or a client)."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="diet_plans")
    title = models.CharField(max_length=150)
    person_name = models.CharField(max_length=120, blank=True)
    height_cm = models.FloatField()
    weight_kg = models.FloatField()
    age = models.PositiveIntegerField()
    sex = models.CharField(max_length=10, choices=Sex.choices)
    activity_level = models.CharField(max_length=12, choices=ActivityLevel.choices)
    goal = models.CharField(max_length=10, choices=Goal.choices)
    bmi = models.FloatField(default=0)
    bmr = models.FloatField(default=0)
    tdee = models.FloatField(default=0)
    target_calories = models.FloatField(default=0)
    days = models.PositiveIntegerField(default=7)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class Meal(models.Model):
    plan = models.ForeignKey(DietPlan, on_delete=models.CASCADE, related_name="meals")
    day_number = models.PositiveIntegerField()
    meal_type = models.CharField(max_length=10, choices=MealType.choices)
    name = models.CharField(max_length=150)
    items = models.TextField(blank=True, help_text="One food item per line")
    calories = models.FloatField(default=0)
    protein_g = models.FloatField(default=0)
    carbs_g = models.FloatField(default=0)
    fat_g = models.FloatField(default=0)
    completed = models.BooleanField(default=False)

    class Meta:
        ordering = ["day_number", "meal_type"]

    def __str__(self):
        return f"Day {self.day_number} {self.meal_type}: {self.name}"
