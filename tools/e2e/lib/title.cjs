/**
 * Prerelease 1 (D-131): helpers to get past the main menu in suites that open the game
 * without ?debug. They also work with versions without a main menu (they do nothing then),
 * so checks against an older published site keep working.
 */
async function hasTitle(page, timeout = 6000) {
  return page.waitForSelector('#title, #start-game', { timeout }).then(() => page.isVisible('#title'), () => false);
}

/** The new-game flow: intro → founder → studio → day one. Without a main menu, just the one-page creator. */
async function newGameFlow(page, { name, studio } = {}) {
  if (await page.isVisible('#intro')) await page.click('#intro-next');
  await page.waitForSelector('#founder-name', { timeout: 10000 });
  if (name) await page.fill('#founder-name', name);
  if (await page.isVisible('#creator-next')) {
    await page.click('#creator-next');
    await page.waitForSelector('#company-name');
  }
  if (studio) await page.fill('#company-name', studio);
  await page.click('#start-game');
  if (await page.waitForSelector('#day-one', { timeout: 3000 }).then(() => true, () => false)) await page.click('#day-one-go');
  await page.waitForTimeout(300);
}

/** From the main menu into the game: Continue if there is a game, otherwise a new one. Returns what it did. */
async function pastTitle(page, opts = {}) {
  if (!(await hasTitle(page))) return 'none';
  if (await page.isVisible('#title-continue')) { await page.click('#title-continue'); await page.waitForTimeout(300); return 'continue'; }
  await page.click('#title-new');
  await newGameFlow(page, opts);
  return 'new';
}

module.exports = { hasTitle, newGameFlow, pastTitle };
