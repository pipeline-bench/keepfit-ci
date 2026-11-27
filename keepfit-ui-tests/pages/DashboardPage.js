/**
 * DashboardPage – today's progress ring, quick step entry, stats,
 * 7-day chart, diet plans and body metrics cards.
 */
const { BasePage } = require('./BasePage');

class DashboardPage extends BasePage {
  constructor(page) {
    super(page);
    this.logStepsLink = page.getByRole('link', { name: 'Log steps' });
    this.ringSteps = page.locator('.ring-num');
    this.ringGoal = page.locator('.ring-sub');
    this.todayCalories = page.locator('.today-stats div').filter({ hasText: 'kcal burned' }).locator('b');
    this.todayDistance = page.locator('.today-stats div').filter({ hasText: 'km walked' }).locator('b');
    this.quickStepsInput = page.getByPlaceholder("Today's steps");
    this.quickSaveButton = page.locator('form.quick-add').getByRole('button', { name: 'Save' });
    this.chart = page.locator('.barchart');
    this.chartBars = page.locator('.barchart .bar-col');
    this.dietPlansCard = page.locator('.card').filter({ has: page.getByRole('heading', { name: 'Your diet plans' }) });
    this.bodyMetricsCard = page.locator('.card').filter({ has: page.getByRole('heading', { name: 'Body metrics' }) });
  }

  async open() {
    await super.open('dashboard');
  }

  /** Value of a stat card, e.g. statValue('This week') -> "8,500 steps" */
  statValue(label) {
    return this.page.locator('.stat').filter({ hasText: label }).locator('.stat-value');
  }

  async quickAddSteps(steps) {
    await this.quickStepsInput.fill(String(steps));
    await this.quickSaveButton.click();
  }

  metric(label) {
    return this.bodyMetricsCard.locator('.metrics > div').filter({ hasText: label }).locator('b');
  }
}

module.exports = { DashboardPage };
