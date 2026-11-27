/**
 * StepsPage – log steps form with live calorie preview,
 * activity chart with range buttons and the history table.
 */
const { BasePage } = require('./BasePage');

class StepsPage extends BasePage {
  constructor(page) {
    super(page);
    this.form = page.locator('form').filter({ has: page.getByRole('heading', { name: 'Log your steps' }) });
    this.dateInput = this.form.getByLabel('Date');
    this.stepsInput = this.form.getByLabel('Steps', { exact: true });
    this.noteInput = this.form.getByLabel(/^Note/);
    this.previewCalories = this.form.locator('.preview div').filter({ hasText: 'kcal' }).locator('b');
    this.previewDistance = this.form.locator('.preview div').filter({ hasText: 'km' }).locator('b');
    this.saveButton = this.form.getByRole('button', { name: 'Save steps' });
    this.formSuccess = this.form.locator('.alert.success');
    this.formError = this.form.locator('.alert.error');

    this.chart = page.locator('.barchart');
    this.historyRows = page.locator('table.table tbody tr');
    this.emptyHistory = page.getByText('No steps logged in this period yet.');
  }

  async open() {
    await super.open('steps');
  }

  rangeButton(days) {
    return this.page.locator('.seg').getByRole('button', { name: `${days}d`, exact: true });
  }

  async logSteps({ date, steps, note }) {
    if (date) await this.dateInput.fill(date);
    await this.stepsInput.fill(String(steps));
    if (note !== undefined) await this.noteInput.fill(note);
    await this.saveButton.click();
  }

  /** History row that contains the given text (e.g. formatted steps "8,500") */
  row(text) {
    return this.historyRows.filter({ hasText: text });
  }

  async editRow(text) {
    await this.row(text).getByRole('button', { name: 'Edit' }).click();
  }

  async deleteRow(text) {
    this.acceptNextDialog();
    await this.row(text).getByRole('button', { name: 'Delete' }).click();
  }
}

module.exports = { StepsPage };
