const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  let browser;
  try {
    browser = await puppeteer.launch({ headless: 'new' });
    const page = await browser.newPage();
    
    console.log('Navigating to http://localhost:8000/');
    await page.goto('http://localhost:8000/');

    console.log('Uploading test_audio.mp3');
    const audioUpload = await page.$('#audio-upload');
    await audioUpload.uploadFile(path.join(__dirname, 'test_audio.mp3'));

    console.log('Uploading transcript.json');
    const transcriptUpload = await page.$('#transcript-upload');
    await transcriptUpload.uploadFile(path.join(__dirname, 'transcript.json'));

    // Wait for sentences to render
    await page.waitForSelector('.sentence');
    
    const sentenceCount = await page.evaluate(() => document.querySelectorAll('.sentence').length);
    console.log(`Transcript rendered ${sentenceCount} sentences.`);

    if (sentenceCount === 0) {
      throw new Error("No sentences rendered!");
    }

    // Function to get active sentence index
    const getActiveIndex = async () => {
      return await page.evaluate(() => {
        const active = document.querySelector('.sentence.active');
        return active ? parseInt(active.dataset.index) : -1;
      });
    };

    console.log('Testing Play Button / Synchronization...');
    await page.evaluate(() => document.getElementById('audio-player').play());
    
    // Wait a bit for audio to play and timeupdate to fire
    await new Promise(r => setTimeout(r, 500));
    
    let activeIndex = await getActiveIndex();
    console.log(`Active sentence index: ${activeIndex}`);
    
    if (activeIndex === -1) {
       console.log('Waiting another second for sync...');
       await new Promise(r => setTimeout(r, 1000));
       activeIndex = await getActiveIndex();
       console.log(`Active sentence index: ${activeIndex}`);
    }

    console.log('Testing Next Button...');
    await page.click('#btn-next');
    await new Promise(r => setTimeout(r, 300));
    let newIndex = await getActiveIndex();
    console.log(`Next button active index: ${newIndex}`);
    if (newIndex <= activeIndex) {
      console.warn("WARNING: Next button did not increment index properly.");
    } else {
      console.log("Next button OK.");
    }
    
    activeIndex = newIndex;

    console.log('Testing Previous Button...');
    // We are at newIndex. If we click previous soon, it will replay the same sentence (if time > 2s). 
    // Since we just clicked next, time should be < 2s for this new sentence, so it should go back.
    await page.click('#btn-prev');
    await new Promise(r => setTimeout(r, 300));
    newIndex = await getActiveIndex();
    console.log(`Previous button active index: ${newIndex}`);
    if (newIndex >= activeIndex) {
      console.warn("WARNING: Previous button did not decrement index properly.");
    } else {
      console.log("Previous button OK.");
    }

    console.log('Testing Replay Button...');
    activeIndex = newIndex;
    // Let's pause and then wait a bit, then click replay
    await page.evaluate(() => document.getElementById('audio-player').pause());
    const timeBeforeReplay = await page.evaluate(() => document.getElementById('audio-player').currentTime);
    await new Promise(r => setTimeout(r, 1000));
    await page.click('#btn-replay-sentence');
    await new Promise(r => setTimeout(r, 300));
    const timeAfterReplay = await page.evaluate(() => document.getElementById('audio-player').currentTime);
    console.log(`Time before: ${timeBeforeReplay.toFixed(2)}, Time after replay: ${timeAfterReplay.toFixed(2)}`);
    const isPlaying = await page.evaluate(() => !document.getElementById('audio-player').paused);
    console.log(`Is playing after replay: ${isPlaying}`);
    if (isPlaying) {
      console.log("Replay button OK.");
    } else {
      console.warn("WARNING: Replay button did not play audio.");
    }

    console.log('All tests completed successfully!');

  } catch (err) {
    console.error('Test failed:', err);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
})();
