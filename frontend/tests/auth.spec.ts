import { test, expect } from '@playwright/test'

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@assistant.local'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@12345'
const API_BASE = process.env.API_BASE || 'http://localhost:5083'

async function loginViaApi(page) {
  const resp = await page.request.post(`${API_BASE}/api/auth/login`, {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  })
  expect(resp.ok()).toBeTruthy()
  const json = await resp.json()
  const token = json.token as string
  await page.addInitScript(token => {
    window.localStorage.setItem('pa_jwt', token)
  }, token)
  return token
}

test.describe('Authentication and routing', () => {
  test('redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/')
    // Expect some login UI; fallback to checking redirect to /login
    await expect(page).toHaveURL(/login/i)
  })

  test('can login via API token injection and reach dashboard', async ({ page }) => {
    await loginViaApi(page)
    await page.goto('/')
    // App should consider us authenticated; expect dashboard visible
    await expect(page).not.toHaveURL(/login/i)
  })
})


