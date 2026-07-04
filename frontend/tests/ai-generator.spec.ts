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

test.describe('AI Task Generator flow', () => {
  test.beforeEach(async ({ page }) => {
    await loginViaApi(page)
  })

  test('generates tasks and creates one from AI suggestions', async ({ page }) => {
    // Intercept AI generate to return deterministic tasks
    await page.route(`${API_BASE}/api/task/ai/generate`, async route => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            message: 'mock',
            tasks: [
              {
                title: 'AI Mock Task',
                description: 'From mocked AI',
                estimatedMinutes: 45,
                priority: 'Medium',
                category: 'General',
                tags: 'ai,mock'
              }
            ]
          })
        })
        return
      }
      await route.fallback()
    })

    await page.goto('/tasks')
    // Open AI Task Generator view via sidebar (label is "AI Generator")
    await page.getByRole('button', { name: /ai generator/i }).or(page.getByRole('link', { name: /ai generator/i })).first().click()
    await expect(page.getByRole('heading', { name: 'AI Task Generator', level: 2 })).toBeVisible()

    // Enter prompt and generate
    await page.getByPlaceholder(/prepare for a client presentation/i).fill('Plan team offsite')
    await page.getByRole('button', { name: /generate tasks/i }).click()

    // Expect mocked card appears
    await expect(page.getByRole('heading', { name: 'AI Mock Task' })).toBeVisible()

    // Create a task from the AI suggestion
    await page.getByRole('button', { name: /create task/i }).first().click()

    // Switch back to board and verify task appears
    await page.getByRole('button', { name: /kanban board/i }).or(page.getByRole('link', { name: /kanban board/i })).first().click()
    await expect(page.getByRole('heading', { name: 'AI Mock Task' }).first()).toBeVisible()
  })
})


