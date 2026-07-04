import { test, expect } from '@playwright/test'

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@assistant.local'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@12345'
const API_BASE = process.env.API_BASE || 'http://localhost:5083'

async function loginViaApi(page) {
  const resp = await page.request.post(`${API_BASE}/api/auth/login`, {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  })
  if (!resp.ok()) throw new Error('Failed to login')
  const { token } = await resp.json()
  await page.addInitScript((t) => localStorage.setItem('pa_jwt', t), token)
  return token as string
}

test.describe('Task management flows', () => {
  let token: string
  test.beforeEach(async ({ page }) => {
    token = await loginViaApi(page)
  })

  test('navigates to Task Management and loads data', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: /task management/i }).click()
    await expect(page).toHaveURL(/\/tasks$/)
    await expect(page.getByText(/Task Board|Productivity Analytics|AI Task Generator/)).toBeVisible()
  })

  test('creates a category and a task via API then shows on board', async ({ page }) => {
    // Create a category via API
    const request = page.request
    const catResp = await request.post(`${API_BASE}/api/task/categories`, {
      data: { name: 'E2E Cat', description: 'e2e', color: '#22C55E' },
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(catResp.ok()).toBeTruthy()
    const category = await catResp.json()

    // Create a task via API
    const taskResp = await request.post(`${API_BASE}/api/task`, {
      data: {
        title: 'E2E Task',
        description: 'Created by Playwright',
        priority: 1,
        status: 0,
        categoryId: category.id,
      },
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(taskResp.ok()).toBeTruthy()

    // Open UI and verify task appears
    await page.goto('/tasks')
    await expect(page.getByRole('heading', { name: 'E2E Task' }).first()).toBeVisible()
  })
})


