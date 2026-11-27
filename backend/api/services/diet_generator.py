"""Generates daily diet programs with breakfast, lunch and dinner.

Each template meal has base nutrition values; portions are scaled so every
meal hits its share of the person's daily calorie target.
"""
from .calculations import MEAL_SPLIT

# (name, items, kcal, protein, carbs, fat, vegetarian)
MEAL_LIBRARY = {
    "breakfast": [
        ("Oatmeal with Berries", ["Rolled oats - 60 g", "Low-fat milk - 200 ml", "Mixed berries - 100 g", "Honey - 1 tsp", "Walnuts - 10 g"], 450, 18, 68, 12, True),
        ("Veggie Omelette & Toast", ["Eggs - 2", "Spinach & tomato - 80 g", "Feta cheese - 20 g", "Whole-grain toast - 1 slice", "Olive oil - 1 tsp"], 420, 25, 28, 22, True),
        ("Greek Yogurt Bowl", ["Greek yogurt - 200 g", "Granola - 40 g", "Banana - 1 small", "Chia seeds - 1 tbsp"], 430, 24, 55, 12, True),
        ("Avocado Egg Toast", ["Whole-grain bread - 2 slices", "Avocado - 1/2", "Boiled egg - 1", "Cherry tomatoes - 60 g"], 440, 18, 42, 22, True),
        ("Turkish Breakfast Plate", ["Boiled eggs - 2", "White cheese - 30 g", "Olives - 6", "Cucumber & tomato - 120 g", "Whole-grain bread - 1 slice"], 460, 26, 30, 26, True),
        ("Protein Smoothie", ["Banana - 1", "Peanut butter - 1 tbsp", "Milk - 250 ml", "Oats - 30 g", "Cocoa - 1 tsp"], 450, 20, 58, 15, True),
        ("Cottage Cheese & Fruit", ["Cottage cheese - 200 g", "Apple - 1", "Cinnamon", "Almonds - 15 g", "Rye crispbread - 2"], 410, 30, 40, 13, True),
    ],
    "lunch": [
        ("Grilled Chicken Salad", ["Grilled chicken breast - 150 g", "Mixed greens - 100 g", "Quinoa - 60 g (dry)", "Cherry tomatoes - 80 g", "Olive oil & lemon dressing - 1 tbsp"], 580, 45, 48, 20, False),
        ("Lentil Soup & Bulgur", ["Red lentil soup - 1 bowl", "Bulgur pilaf - 120 g", "Shepherd's salad - 1 plate", "Yogurt - 100 g"], 560, 26, 85, 12, True),
        ("Turkey Wrap", ["Whole-wheat tortilla - 1 large", "Turkey slices - 100 g", "Hummus - 2 tbsp", "Lettuce, carrot, cucumber - 80 g", "Apple - 1"], 570, 38, 65, 16, False),
        ("Tuna Pasta Bowl", ["Whole-wheat pasta - 80 g (dry)", "Tuna in water - 120 g", "Sweet corn - 50 g", "Bell pepper - 60 g", "Olive oil - 1 tsp"], 590, 42, 72, 14, False),
        ("Chickpea Buddha Bowl", ["Roasted chickpeas - 150 g", "Brown rice - 70 g (dry)", "Roasted vegetables - 150 g", "Tahini - 1 tbsp", "Spinach - 40 g"], 600, 22, 85, 18, True),
        ("Beef & Veggie Stir-Fry", ["Lean beef strips - 130 g", "Broccoli, pepper, carrot - 180 g", "Basmati rice - 70 g (dry)", "Soy sauce - 1 tbsp", "Sesame oil - 1 tsp"], 610, 40, 70, 17, False),
        ("Stuffed Peppers with Yogurt", ["Rice & herb stuffed peppers - 3", "Garlic yogurt - 120 g", "Green salad - 1 plate"], 550, 18, 80, 17, True),
    ],
    "dinner": [
        ("Baked Salmon & Vegetables", ["Salmon fillet - 150 g", "Steamed broccoli - 150 g", "Sweet potato - 150 g", "Lemon & herbs"], 520, 36, 40, 22, False),
        ("Chicken & Sweet Potato", ["Oven chicken thigh (skinless) - 150 g", "Roasted sweet potato - 150 g", "Green beans - 120 g", "Olive oil - 1 tsp"], 500, 38, 45, 16, False),
        ("Vegetable Curry with Rice", ["Mixed vegetable & chickpea curry - 300 g", "Basmati rice - 60 g (dry)", "Plain yogurt - 80 g"], 510, 18, 78, 14, True),
        ("Grilled Fish & Salad", ["White fish (sea bass) - 180 g", "Arugula salad - 120 g", "Boiled potatoes - 150 g", "Olive oil - 1 tbsp"], 490, 38, 35, 20, False),
        ("Turkey Meatballs & Bulgur", ["Lean turkey meatballs - 150 g", "Bulgur pilaf - 100 g", "Grilled tomatoes & peppers - 120 g", "Cacik - 100 g"], 530, 40, 50, 17, False),
        ("Spinach & Egg Bake", ["Spinach - 200 g", "Eggs - 2", "Onion - 1/2", "Yogurt - 100 g", "Whole-grain bread - 1 slice"], 450, 28, 30, 22, True),
        ("Tofu Noodle Stir-Fry", ["Firm tofu - 150 g", "Rice noodles - 60 g (dry)", "Mixed vegetables - 180 g", "Peanut sauce - 1 tbsp"], 500, 25, 62, 17, True),
    ],
}


def _fmt_factor(f: float) -> str:
    return f"x{f:.2f}".rstrip("0").rstrip(".")


def generate_meals(target_calories: float, days: int, vegetarian: bool = False, seed: int = 0) -> list[dict]:
    meals = []
    for day in range(1, days + 1):
        for meal_type, share in MEAL_SPLIT.items():
            options = [m for m in MEAL_LIBRARY[meal_type] if m[6] or not vegetarian]
            name, items, kcal, p, c, f, _veg = options[(day - 1 + seed) % len(options)]
            target = target_calories * share
            factor = max(0.5, min(2.0, target / kcal))
            factor = round(factor, 1)  # portions in 10% steps
            portion_note = "Standard portion" if factor == 1 else f"Portion size {_fmt_factor(factor)} of the amounts below"
            meals.append(
                {
                    "day_number": day,
                    "meal_type": meal_type,
                    "name": name,
                    "items": "\n".join([portion_note, *items]),
                    "calories": round(kcal * factor),
                    "protein_g": round(p * factor, 1),
                    "carbs_g": round(c * factor, 1),
                    "fat_g": round(f * factor, 1),
                }
            )
    return meals
