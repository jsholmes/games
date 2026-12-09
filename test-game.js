const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 800, height: 1000 }
  });
  const page = await context.newPage();
  
  // Go to the game
  await page.goto('http://localhost:8080/lo-que-comemos/');
  await page.waitForTimeout(1000);
  
  // Take screenshot of menu
  await page.screenshot({ path: '/opt/cursor/artifacts/1-menu.png', fullPage: false });
  console.log('✓ Menu screenshot');
  
  // Test Match game
  await page.click('text=Emparejar');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '/opt/cursor/artifacts/2-match-game.png', fullPage: false });
  console.log('✓ Match game screenshot');
  
  // Click an answer
  const choices = await page.$$('.choice-btn');
  if (choices.length > 0) {
    await choices[0].click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: '/opt/cursor/artifacts/3-match-answer.png', fullPage: false });
    console.log('✓ Answer feedback screenshot');
  }
  
  // Go back to menu
  await page.click('text=Menú');
  await page.waitForTimeout(500);
  
  // Test Listen game
  await page.click('text=Escuchar');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '/opt/cursor/artifacts/4-listen-game.png', fullPage: false });
  console.log('✓ Listen game screenshot');
  
  // Go back to menu
  await page.click('text=Menú');
  await page.waitForTimeout(500);
  
  // Test Restaurant game
  await page.click('text=Restaurante');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '/opt/cursor/artifacts/5-restaurant-game.png', fullPage: false });
  console.log('✓ Restaurant game screenshot');
  
  // Go back to menu
  await page.click('text=Menú');
  await page.waitForTimeout(500);
  
  // Test Sort game
  await page.click('text=Ordenar');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '/opt/cursor/artifacts/6-sort-game.png', fullPage: false });
  console.log('✓ Sort game screenshot');
  
  // Test index page
  await page.goto('http://localhost:8080/');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '/opt/cursor/artifacts/7-main-index.png', fullPage: false });
  console.log('✓ Main index screenshot');
  
  await browser.close();
  console.log('✓ All tests completed!');
})();
