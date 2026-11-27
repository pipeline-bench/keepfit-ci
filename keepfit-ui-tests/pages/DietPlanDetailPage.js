/**
 * DietPlanDetailPage – one diet plan: summary cards, day tabs and the
 * Breakfast / Lunch / Dinner meal cards.
 */
const { BasePage } = require('./BasePage');

class DietPlanDetailPage extends BasePage {
  constructor(page) {
    super(page);
    this.backLink = page.getByRole('link', { name: 'All diet plans' });
    this.dayTabs = page.locator('.day-tabs button').filter({ hasText: /^Day \d+$/ });
    this.addDayButton = page.getByRole('button', { name: 'Add a day' });
    this.dailyTarget = page.locator('.card.mini.hl b');
    this.bmiCard = page.locator('.card.mini').filter({ hasText: 'BMI' }).locator('b');
    this.daySummary = page.locator('.day-summary');
    this.notes = page.locator('.alert.info');
  }

  dayTab(n) {
    return this.page.locator('.day-tabs').getByRole('button', { name: `Day ${n}`, exact: true });
  }

  async selectDay(n) {
    await this.dayTab(n).click();
  }

  /** slot("Breakfast" | "Lunch" | "Dinner") */
  slot(name) {
    return this.page.locator('.slot').filter({ has: this.page.getByRole('heading', { name, exact: true }) });
  }

  meals(slotName) {
    return this.slot(slotName).locator('.meal');
  }

  meal(slotName, mealName) {
    return this.meals(slotName).filter({ has: this.page.getByRole('heading', { name: mealName }) });
  }

  async toggleEaten(slotName, index = 0) {
    await this.meals(slotName).nth(index).getByRole('button', { name: /Mark as (not )?eaten/ }).click();
  }

  async openAddMealForm(slotName) {
    await this.slot(slotName).getByRole('button', { name: /^Add .* item$/ }).click();
  }

  /** Fill and save the meal form that is open inside a slot */
  async saveMealForm(slotName, meal) {
    const form = this.slot(slotName).locator('form.meal-form');
    if (meal.name !== undefined) await form.getByLabel('Meal name').fill(meal.name);
    if (meal.items !== undefined) await form.getByLabel(/^Foods/).fill(meal.items);
    if (meal.calories !== undefined) await form.getByLabel('kcal').fill(String(meal.calories));
    if (meal.protein_g !== undefined) await form.getByLabel('Protein g').fill(String(meal.protein_g));
    if (meal.carbs_g !== undefined) await form.getByLabel('Carbs g').fill(String(meal.carbs_g));
    if (meal.fat_g !== undefined) await form.getByLabel('Fat g').fill(String(meal.fat_g));
    await form.getByRole('button', { name: 'Save meal' }).click();
  }

  async addMeal(slotName, meal) {
    await this.openAddMealForm(slotName);
    await this.saveMealForm(slotName, meal);
  }

  async editMeal(slotName, index, changes) {
    await this.meals(slotName).nth(index).getByRole('button', { name: 'Edit' }).click();
    await this.saveMealForm(slotName, changes);
  }

  async deleteMeal(slotName, index = 0) {
    this.acceptNextDialog();
    await this.meals(slotName).nth(index).getByRole('button', { name: 'Delete' }).click();
  }

  /** Total kcal shown at the top-right of a slot card */
  slotCalories(slotName) {
    return this.slot(slotName).locator('.slot-kcal');
  }
}

module.exports = { DietPlanDetailPage };
