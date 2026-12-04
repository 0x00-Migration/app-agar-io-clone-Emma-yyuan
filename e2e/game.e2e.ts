// End-to-end tests in the real Dopame runtime (acdev test). Each test starts with
// a fresh app, so every test also covers the first start.
import { test, expect } from 'acdev/test'

async function play(app: any, name: string, bots = 0) {
  await app.getByRole('textbox', { name: 'Player name' }).fill(name)
  if (bots) await app.getByRole('spinbutton', { name: 'Computer players' }).fill(String(bots))
  await app.getByRole('button', { name: 'Play' }).click()
  await expect(app.getByRole('status', { name: 'Leaderboard' })).toContainText(name)
}

test('a player joins the game and shows on the leaderboard', async ({ app }) => {
  await play(app!, 'Emma')
  await expect(app!.getByRole('group', { name: 'Movement' })).toBeVisible()
})

test('computer players join the game', async ({ app }) => {
  await play(app!, 'Emma', 3)
  await expect(app!.getByRole('status', { name: 'Leaderboard' })).toContainText('Bot_')
})

test('the movement buttons move the player', async ({ app }) => {
  await play(app!, 'Emma')
  const status = app!.locator('#playerStatus')
  const before = await status.textContent()
  await app!.getByRole('button', { name: 'Move right' }).click()
  await new Promise((resolve) => setTimeout(resolve, 1500))
  await app!.getByRole('button', { name: 'Stop' }).click()
  expect(await status.textContent()).not.toBe(before)
})

test('a chat message shows in the chat', async ({ app }) => {
  await play(app!, 'Emma')
  const chat = app!.getByRole('textbox', { name: 'Chat message' })
  await chat.fill('hello')
  await chat.press('Enter')
  await expect(app!.getByRole('log', { name: 'Chat messages' })).toContainText('hello')
})

test('a setting is kept after a reload', async ({ app }) => {
  await app!.getByRole('button', { name: 'Settings' }).click()
  await app!.getByRole('checkbox', { name: 'Show mass' }).check()
  await app!.reload()
  await app!.getByRole('button', { name: 'Settings' }).click()
  await expect(app!.getByRole('checkbox', { name: 'Show mass' })).toBeChecked()
})

// A single-app test session cannot open a second window ("apps.open is not supported in
// this session"), so this one runs only with --desktop; on Dopame the button opens it.
if (process.env.ACDEV_DESKTOP) test('two windows play in the same game', async ({ app, acde }) => {
  // The button is on the start menu: open the second window first, then both play.
  await app!.getByRole('button', { name: 'Open another window' }).click()
  const second = acde.window({ app: 'agar-io-clone', id: 2 })
  await second.waitFor({ state: 'open' })
  await play(app!, 'Emma')
  await play(second, 'Tom')
  await expect(second.getByRole('status', { name: 'Leaderboard' })).toContainText('Emma')
  await expect(app!.getByRole('status', { name: 'Leaderboard' })).toContainText('Tom')
})
