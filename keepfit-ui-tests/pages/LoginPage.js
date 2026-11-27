/**
 * LoginPage – the landing page: log in, sign up and "Continue as guest".
 */
const { BasePage } = require('./BasePage');

class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.heroTitle = page.locator('.hero h1');
    this.formTitle = page.locator('.auth-card h2');
    this.loginTab = page.locator('.tabs').getByRole('button', { name: 'Log in' });
    this.signupTab = page.locator('.tabs').getByRole('button', { name: 'Sign up' });
    this.form = page.locator('.auth-card form');
    this.fullNameInput = this.form.getByLabel('Full name');
    this.usernameInput = this.form.getByLabel(/^Username/);
    this.emailInput = this.form.getByLabel(/^Email/);
    this.passwordInput = this.form.getByLabel('Password');
    this.loginButton = this.form.getByRole('button', { name: 'Log in' });
    this.createAccountButton = this.form.getByRole('button', { name: 'Create account' });
    this.guestButton = page.getByRole('button', { name: 'Continue as guest' });
    this.formError = this.form.locator('.alert.error');
  }

  async open() {
    await super.open('landing');
  }

  async login(username, password) {
    await this.loginTab.click();
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async signUp({ full_name = '', username, email = '', password }) {
    await this.signupTab.click();
    await this.fullNameInput.fill(full_name);
    await this.usernameInput.fill(username);
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.createAccountButton.click();
  }

  async continueAsGuest() {
    await this.guestButton.click();
  }
}

module.exports = { LoginPage };
