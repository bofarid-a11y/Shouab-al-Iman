// Check the deployed site in a real browser, without selecting audio or submitting reviews.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const origin = 'https://shouabaliman.nl';
const expected = 'Tarifit — ثَارِيفِيثْ (experimenteel)';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  const executablePath = process.env.CHROME_PATH || execFileSync('which',['google-chrome'],{encoding:'utf8'}).trim();
  const browser = await chromium.launch({executablePath, args:['--no-sandbox'], headless:true});
  try {
    const page = await browser.newPage();
    // Pages deployment is asynchronous; only begin once both live pickers show the new option.
    let ready = false;
    for (let attempt=0; attempt<24 && !ready; attempt++) {
      try {
        ready = true;
        for (const home of ['/index.html','/ar.html']) {
          await page.goto(origin+home, {waitUntil:'domcontentloaded',timeout:30000});
          if (await page.locator('#lessonPicker select[name=lang] option[value=RIF]').count() !== 1) ready = false;
        }
      } catch (_) { ready = false; }
      if (!ready) await sleep(15000);
    }
    assert(ready,'Published homepages did not show the new option in time');
    for (const home of ['/index.html','/ar.html']) {
      for (const lang of ['RIF','NL','AR']) {
        for (const grade of (lang === 'RIF' ? ['3'] : ['3','4','5','6','7','8'])) {
          await page.goto(origin+home,{waitUntil:'domcontentloaded'});
          const picker = page.locator('#lessonPicker form');
          const select = picker.locator('select[name=lang]');
          assert.deepEqual((await select.locator('option').evaluateAll(opts=>opts.map(o=>o.value))).sort(), ['AR','NL','RIF']);
          assert.equal(await select.locator('option[value=RIF]').textContent(), expected);
          await picker.locator('select[name=grade]').selectOption(grade);
          await select.selectOption(lang);
          await Promise.all([page.waitForURL(lang === 'RIF' ? '**/modules/arena-voice-002-r01/**' : '**/lesson.html?*'),picker.locator('button').click()]);
          if (lang === 'RIF') {
            assert.equal(new URL(page.url()).pathname, '/modules/arena-voice-002-r01/');
            assert(await page.locator('#localFiles[type=file][multiple]').count() === 1);
            assert((await page.locator('h1').textContent()).includes(expected));
          } else {
            assert.equal(await page.locator('#grade').inputValue(),grade);
            assert.equal(await page.locator('#lang').inputValue(),lang);
            assert((await page.locator('#story').textContent()).trim());
          }
          console.log(`PASS ${home} ${lang} ${grade}: ${page.url()}`);
        }
      }
    }
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
