import { test, expect } from '../../fixtures/base.fixture';
import { users } from '../../data/users';

test.describe('Login – Page structure', () => {

  test('login page loads with Sign In heading', async ({ loginPage, page }) => {
    await loginPage.gotoSignIn();

    await expect(page.getByText('Sign In').first()).toBeVisible();
  });

  test('email field is visible on first step', async ({ loginPage, page }) => {
    await loginPage.gotoSignIn();

    await expect(page.locator('#idp-discovery-username')).toBeVisible();
  });

  test('Next button is visible on first step', async ({ loginPage, page }) => {
    await loginPage.gotoSignIn();

    await expect(page.locator('#idp-discovery-submit')).toBeVisible();
  });

  test('password field and Sign In button appear after Next', async ({ loginPage, page }) => {
    await loginPage.gotoSignIn();
    await loginPage.fillEmail(users.test.username);

    await expect(page.locator('#okta-signin-password')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#okta-signin-submit')).toBeVisible();
  });

});

test.describe('Login – Validation', () => {

  test('shows error for wrong credentials', async ({ loginPage }) => {
    await loginPage.gotoSignIn();
    await loginPage.fillEmail('wrong@example.com');
    await loginPage.fillPassword('BadPassword123!');
    await loginPage.clickSignIn();

    await loginPage.expectFormError();
  });

});

test.describe('Login – Successful login', () => {

  test('valid credentials redirect away from /login', async ({ loginPage }) => {
    await loginPage.gotoSignIn();
    await loginPage.login(users.test.username, users.test.password);

    await loginPage.expectSuccessfulLogin();
  });

});
