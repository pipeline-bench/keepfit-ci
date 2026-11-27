/**
 * DietPlansPage – the "New diet program" form and the list of saved plans.
 */
const { BasePage } = require('./BasePage');

class DietPlansPage extends BasePage {
  constructor(page) {
    super(page);
    this.form = page.locator('form').filter({ has: page.getByRole('heading', { name: 'New diet program' }) });
    this.forMeButton = this.form.getByRole('button', { name: 'For me' });
    this.forSomeoneElseButton = this.form.getByRole('button', { name: 'For someone else' });
    this.personNameInput = this.form.getByLabel("Person's name");
    this.heightInput = this.form.getByLabel('Height (cm)');
    this.weightInput = this.form.getByLabel('Weight (kg)');
    this.ageInput = this.form.getByLabel('Age', { exact: true });
    this.sexSelect = this.form.getByLabel('Sex');
    this.activitySelect = this.form.getByLabel('Activity level');
    this.daysSelect = this.form.getByLabel('Number of days');
    this.fillModeSelect = this.form.getByLabel('How to fill meals');
    this.vegetarianCheckbox = this.form.getByLabel('Vegetarian meals only');
    this.titleInput = this.form.getByLabel(/^Plan title/);
    this.notesInput = this.form.getByLabel(/^Notes/);
    this.createButton = this.form.getByRole('button', { name: 'Create diet program' });

    this.previewBmi = this.form.locator('.metric-preview > div').filter({ hasText: 'BMI' }).locator('b');
    this.previewTarget = this.form.locator('.metric-preview .hl b');

    this.planCards = page.locator('.plan-card');
    this.emptyState = page.getByRole('heading', { name: 'No diet plans yet' });
  }

  async open() {
    await super.open('dietPlans');
  }

  goalButton(goalLabel) {
    return this.form.getByRole('button', { name: goalLabel, exact: true });
  }

  /**
   * Fill the form. data: { forSomeoneElse, person_name, height_cm, weight_kg, age, sex,
   * activity_level, goalLabel ("Lose weight"), days, mode ("auto"|"manual"), vegetarian, title, notes }
   */
  async fillForm(data) {
    if (data.forSomeoneElse) {
      await this.forSomeoneElseButton.click();
      await this.personNameInput.fill(data.person_name);
    }
    await this.heightInput.fill(String(data.height_cm));
    await this.weightInput.fill(String(data.weight_kg));
    await this.ageInput.fill(String(data.age));
    if (data.sex) await this.sexSelect.selectOption(data.sex);
    if (data.activity_level) await this.activitySelect.selectOption(data.activity_level);
    if (data.goalLabel) await this.goalButton(data.goalLabel).click();
    if (data.days) await this.daysSelect.selectOption(String(data.days));
    if (data.mode) await this.fillModeSelect.selectOption(data.mode);
    if (data.vegetarian) await this.vegetarianCheckbox.check();
    if (data.title) await this.titleInput.fill(data.title);
    if (data.notes) await this.notesInput.fill(data.notes);
  }

  async createPlan(data) {
    await this.fillForm(data);
    await this.createButton.click();
  }

  planCard(title) {
    return this.planCards.filter({ hasText: title });
  }

  async deletePlan(title) {
    this.acceptNextDialog();
    await this.planCard(title).getByRole('button', { name: 'Delete plan' }).click();
  }
}

module.exports = { DietPlansPage };
