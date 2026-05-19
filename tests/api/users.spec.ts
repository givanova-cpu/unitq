import { test, expect } from '@playwright/test';
import { ApiClient } from '../../utils/apiClient';

const API_BASE = process.env.API_BASE_URL || 'https://jsonplaceholder.typicode.com';

test.describe('Users API', () => {
  test('GET /users returns a list of users', async ({ request }) => {
    const client = new ApiClient(request, API_BASE);
    const users = await client.get<{ id: number; name: string }[]>('/users');

    expect(Array.isArray(users)).toBe(true);
    expect(users.length).toBeGreaterThan(0);
    expect(users[0]).toHaveProperty('id');
    expect(users[0]).toHaveProperty('name');
  });

  test('POST /posts creates a new post', async ({ request }) => {
    const client = new ApiClient(request, API_BASE);
    const newPost = await client.post<{ id: number }>('/posts', {
      title: 'Test Post',
      body: 'Automated test content',
      userId: 1,
    });

    expect(newPost).toHaveProperty('id');
  });
});
