import { test, expect } from '../../fixtures/base.fixture';
import { users } from '../../data/users';

test.describe('Login', () => {
  test('successful login with valid credentials', async ({ loginPage, page }) => {
    await loginPage.goto();
    await loginPage.login(users.standard.username, users.standard.password);

    await expect(page).toHaveURL(/dashboard/);
  });

  test('shows error on invalid credentials', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login('wrong@example.com', 'WrongPass!');

    await loginPage.expectErrorMessage('Invalid username or password');
  });

  test('login page has correct title', async ({ loginPage, page }) => {
    await loginPage.goto();

    await expect(page).toHaveTitle(/Login/);
  });
});
