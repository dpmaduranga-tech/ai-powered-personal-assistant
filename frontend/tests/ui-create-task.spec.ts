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
}

test.describe('Create task via UI', () => {
  test.beforeEach(async ({ page }) => {
    await loginViaApi(page)
  })

  test('opens New Task form, submits, and shows on board', async ({ page }) => {
    const title = `UI Task ${Date.now()}`
    await page.goto('/tasks')
    // Ensure on Kanban board
    await expect(page.getByRole('heading', { name: 'Task Board' })).toBeVisible()
    // Open form
    await page.getByRole('button', { name: /new task/i }).click()
    // Fill required Title
    await page.getByLabel('Title *').fill(title)
    // Optional description
    await page.getByLabel(/description/i).fill('Created via Playwright UI test')
    // Submit
    await page.getByRole('button', { name: /create task/i }).click()
    // Verify appears on board
    await expect(page.getByRole('heading', { name: title }).first()).toBeVisible()
  })
})


