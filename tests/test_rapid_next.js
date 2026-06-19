const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  let browser;
  try {
    browser = await puppeteer.launch({ headless: 'new' });
    const page = await browser.newPage();
    
    await page.goto('http://localhost:8000/');

    const audioUpload = await page.$('#audio-upload');
    await audioUpload.uploadFile(path.join(__dirname, 'test_audio.mp3'));

    const transcriptUpload = await page.$('#transcript-upload');
    await transcriptUpload.uploadFile(path.join(__dirname, 'transcript.json'));

    await page.waitForSelector('.sentence');
    
    console.log('Testing Rapid Next Button Clicks...');
    await page.evaluate(() => document.getElementById('audio-player').play());
    await new Promise(r => setTimeout(r, 500));
    
    // Click 3 times rapidly
    await page.click('#btn-next');
    await page.click('#btn-next');
    await page.click('#btn-next');
    
    await new Promise(r => setTimeout(r, 500));
    
    const isPlaying = await page.evaluate(() => !document.getElementById('audio-player').paused);
    const currentTime = await page.evaluate(() => document.getElementById('audio-player').currentTime);
    const isMuted = await page.evaluate(() => document.getElementById('audio-player').muted);
    const volume = await page.evaluate(() => document.getElementById('audio-player').volume);
    const readyState = await page.evaluate(() => document.getElementById('audio-player').readyState);
    const networkState = await page.evaluate(() => document.getElementById('audio-player').networkState);
    const error = await page.evaluate(() => {
       const err = document.getElementById('audio-player').error;
       return err ? err.code + ': ' + err.message : null;
    });

    console.log(`isPlaying: ${isPlaying}, currentTime: ${currentTime.toFixed(2)}, isMuted: ${isMuted}, volume: ${volume}, readyState: ${readyState}, networkState: ${networkState}, error: ${error}`);

  } catch (err) {
    console.error('Test failed:', err);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
})();
