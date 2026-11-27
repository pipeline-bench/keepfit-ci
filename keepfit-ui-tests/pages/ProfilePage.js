/**
 * ProfilePage – personal details form, BMI/BMR/TDEE metrics and
 * the "Create your account" form shown to guests.
 */
const { BasePage } = require('./BasePage');

class ProfilePage extends BasePage {
  constructor(page) {
    super(page);
    this.detailsForm = page.locator('form').filter({ has: page.getByRole('heading', { name: 'Personal details' }) });
    this.fullNameInput = this.detailsForm.getByLabel('Full name');
    this.heightInput = this.detailsForm.getByLabel('Height (cm)');
    this.weightInput = this.detailsForm.getByLabel('Weight (kg)');
    this.ageInput = this.detailsForm.getByLabel('Age', { exact: true });
    this.sexSelect = this.detailsForm.getByLabel('Sex');
    this.activitySelect = this.detailsForm.getByLabel('Activity level');
    this.stepGoalInput = this.detailsForm.getByLabel('Daily step goal');
    this.saveButton = this.detailsForm.getByRole('button', { name: 'Save profile' });

    this.bmiValue = page.locator('.bmi-big b');
    this.bmiCategory = page.locator('.bmi-big .tag');
    this.metricsEmptyState = page.getByText('Enter height and weight to see your BMI.');

    this.upgradeForm = page.locator('form.accent');
    this.upgradeUsername = this.upgradeForm.getByLabel('Username');
    this.upgradePassword = this.upgradeForm.getByLabel('Password');
    this.upgradeButton = this.upgradeForm.getByRole('button', { name: 'Create account' });
  }

  async open() {
    await super.open('profile');
  }

  /** Fill only the fields that are given, then save */
  async saveProfile({ full_name, height_cm, weight_kg, age, sex, activity_level, daily_step_goal }) {
    if (full_name !== undefined) await this.fullNameInput.fill(String(full_name));
    if (height_cm !== undefined) await this.heightInput.fill(String(height_cm));
    if (weight_kg !== undefined) await this.weightInput.fill(String(weight_kg));
    if (age !== undefined) await this.ageInput.fill(String(age));
    if (sex !== undefined) await this.sexSelect.selectOption(sex);
    if (activity_level !== undefined) await this.activitySelect.selectOption(activity_level);
    if (daily_step_goal !== undefined) await this.stepGoalInput.fill(String(daily_step_goal));
    await this.saveButton.click();
  }

  /** BMR / TDEE value from the metrics card, e.g. metric('TDEE') -> "2,503 kcal" */
  metric(label) {
    return this.page.locator('.metrics.compact > div').filter({ hasText: label }).locator('b');
  }

  async upgradeGuest(username, password) {
    await this.upgradeUsername.fill(username);
    await this.upgradePassword.fill(password);
    await this.upgradeButton.click();
  }
}

module.exports = { ProfilePage };
