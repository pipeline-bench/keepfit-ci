/**
 * BasePage – shared parts of every screen:
 * navigation, the sidebar menu, page heading and alerts.
 */
const env = require('../config/env');

class BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.heading = page.locator('h1').first();
    this.sidebar = page.locator('aside.sidebar');
    this.userName = this.sidebar.locator('.user-name');
    this.userType = this.sidebar.locator('.user-sub');
    this.logoutButton = this.sidebar.getByRole('button', { name: /Log out|Exit guest mode/ });
    this.guestBanner = page.locator('.guest-banner');
    this.successAlert = page.locator('.alert.success');
    this.errorAlert = page.locator('.alert.error');
    this.infoAlert = page.locator('.alert.info');
  }

  /** Open a page by its key in url/url.json (e.g. "dashboard") or a raw path */
  async open(pageKeyOrPath = '') {
    const path = env.pages[pageKeyOrPath] ?? pageKeyOrPath;
    await this.page.goto(path);
  }

  /** Click an item in the left sidebar menu: Dashboard, Steps, Diet Plans, Profile */
  async goTo(menuItem) {
    await this.sidebar.getByRole('link', { name: menuItem, exact: true }).click();
  }

  async logout() {
    await this.logoutButton.click();
  }

  /** Confirm the next browser dialog (used by delete buttons) */
  acceptNextDialog() {
    this.page.once('dialog', (dialog) => dialog.accept());
  }

  /** Store a login token in the browser so the app starts logged in */
  async loginWithToken(token) {
    await this.page.goto(env.pages.landing);
    await this.page.evaluate(([key, value]) => localStorage.setItem(key, value), [env.tokenKey, token]);
  }

  async getToken() {
    return this.page.evaluate((key) => localStorage.getItem(key), env.tokenKey);
  }
}

module.exports = { BasePage };
