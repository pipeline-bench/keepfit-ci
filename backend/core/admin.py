from django.contrib import admin

from .models import DietPlan, Meal, Profile, StepEntry


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "is_guest", "height_cm", "weight_kg", "age", "sex", "daily_step_goal")
    list_filter = ("is_guest", "sex", "activity_level")
    search_fields = ("user__username", "full_name")


@admin.register(StepEntry)
class StepEntryAdmin(admin.ModelAdmin):
    list_display = ("user", "date", "steps", "distance_km", "calories")
    list_filter = ("date",)
    search_fields = ("user__username",)


class MealInline(admin.TabularInline):
    model = Meal
    extra = 0


@admin.register(DietPlan)
class DietPlanAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "person_name", "goal", "target_calories", "days", "created_at")
    list_filter = ("goal", "sex")
    search_fields = ("title", "person_name", "user__username")
    inlines = [MealInline]
