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

// The actions the system agent calls (acdev action / acde.action).
test('the agent joins, adds computer players, moves and reads the status', async ({ app, acde }) => {
  await expect(app!.getByRole('button', { name: 'Play' })).toBeVisible()
  const before: any = await acde.action('agar-io-clone', 'get_status', {})
  expect(before.output.playing).toBe(false)

  const joined: any = await acde.action('agar-io-clone', 'join_game', { name: 'Agent' })
  expect(joined.ok).toBe(true)
  expect(joined.output.leaderboard).toContain('Agent')

  expect((await acde.action('agar-io-clone', 'set_computer_players', { count: 2 }) as any).ok).toBe(true)
  await expect(app!.getByRole('status', { name: 'Leaderboard' })).toContainText('Bot_')

  await new Promise((r) => setTimeout(r, 1200))
  const start: any = await acde.action('agar-io-clone', 'get_status', {})
  // Move away from the nearer side wall (the world is 5000 wide), so a cell that
  // spawned against the wall still has room to move.
  const right = start.output.position.x < 2500
  expect((await acde.action('agar-io-clone', 'move', { direction: right ? 'right' : 'left' }) as any).ok).toBe(true)
  await new Promise((r) => setTimeout(r, 2000))
  const moved: any = await acde.action('agar-io-clone', 'get_status', {})
  if (right) expect(moved.output.position.x).toBeGreaterThan(start.output.position.x)
  else expect(moved.output.position.x).toBeLessThan(start.output.position.x)
  expect((await acde.action('agar-io-clone', 'move', { direction: 'stop' }) as any).ok).toBe(true)
})

test('the agent gets a clear error before joining', async ({ app, acde }) => {
  await expect(app!.getByRole('button', { name: 'Play' })).toBeVisible()
  const answer: any = await acde.action('agar-io-clone', 'move', { direction: 'up' }).catch((e: any) => ({ error: { code: 'thrown', message: String(e?.message ?? e) } }))
  expect(answer.error.code).toBe('not_playing')
})
