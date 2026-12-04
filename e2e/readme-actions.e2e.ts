// Runs the steps of the README table "How to test each action" in order and checks
// the expected results, so the table stays true.
import { test, expect } from 'acdev/test'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

test('the README action table: every step gives the result it says', async ({ app, acde }) => {
  const call = (name: string, args: any) => acde.action('agar-io-clone', name, args) as Promise<any>
  await expect(app!.getByRole('button', { name: 'Play' })).toBeVisible()

  const before = (await call('get_status', {})).output
  expect(before).toMatchObject({ playing: false, mass: 0, cells: 0, position: null })

  const early: any = await call('move', { direction: 'up' }).catch((e: any) => ({ error: { code: 'thrown', message: String(e) } }))
  expect(early.error.code).toBe('not_playing')

  const joined = (await call('join_game', { name: 'Agent' })).output
  expect(joined).toMatchObject({ playing: true, name: 'Agent', world: { width: 5000, height: 5000 } })
  expect(joined.leaderboard).toContain('Agent')

  expect((await call('set_computer_players', { count: 2 })).output).toEqual({ computerPlayers: 2 })
  await expect(app!.getByRole('status', { name: 'Leaderboard' })).toContainText('Bot_')

  await wait(1000)
  const start = (await call('get_status', {})).output
  const right = start.position.x < 2500
  expect((await call('move', { direction: right ? 'right' : 'left' })).output).toEqual({ direction: right ? 'right' : 'left' })
  await wait(2000)
  const moved = (await call('get_status', {})).output
  if (right) expect(moved.position.x).toBeGreaterThan(start.position.x)
  else expect(moved.position.x).toBeLessThan(start.position.x)
  expect((await call('move', { direction: 'stop' })).output).toEqual({ direction: 'stop' })

  // Eat for a while (keep moving through the food), then split and feed.
  await call('move', { direction: moved.position.y < 2500 ? 'down' : 'up' })
  await wait(10000)
  await call('move', { direction: 'stop' })
  const grown = (await call('get_status', {})).output
  expect(grown.mass).toBeGreaterThan(joined.mass)

  expect((await call('split', {})).output).toEqual({})
  await wait(500)
  const split = (await call('get_status', {})).output
  // A cell splits only with mass 20 or more (the original rule).
  expect(split.cells).toBe(grown.mass >= 20 ? 2 : 1)
  expect((await call('feed', {})).output).toEqual({})
  // Feeding needs a cell of mass 30 or more (the original rule), so only the answer is checked here.
})
