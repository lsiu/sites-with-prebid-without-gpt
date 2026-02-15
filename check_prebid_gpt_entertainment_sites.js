const { chromium } = require('playwright');

async function checkWebsite(url) {
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    // Set a timeout and navigate to the page
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    
    // Wait a bit more for scripts to load
    await page.waitForTimeout(5000);
    
    // Evaluate the presence of pbjs (Prebid.js) and googletag (Google Publisher Tag)
    const result = await page.evaluate(() => {
      return {
        hasPrebid: typeof window.pbjs !== 'undefined',
        hasGoogletag: typeof window.googletag !== 'undefined',
        url: window.location.href
      };
    });
    
    await browser.close();
    return result;
  } catch (error) {
    console.error(`Error checking ${url}:`, error.message);
    if (browser) {
      await browser.close();
    }
    return { error: error.message, url };
  }
}

// List of potential websites that might use Prebid.js without Google Publisher Tag
// Focusing on sites that might use alternative ad servers like Amazon, Index Exchange, etc.
const websites = [
  'https://www.ign.com',
  'https://www.gamespot.com',
  'https://www.imdb.com',
  'https://www.eonline.com',
  'https://www.tmz.com',
  'https://www.bustle.com',
  'https://www.upworthy.com',
  'https://www.howtogeek.com',
  'https://www.lifehacker.com',
  'https://www.gizmodo.com'
];

async function checkWebsites() {
  console.log('Checking websites for Prebid.js and Google Publisher Tag...\n');
  
  const results = [];
  
  for (const site of websites) {
    console.log(`Checking ${site}...`);
    const result = await checkWebsite(site);
    results.push(result);
    
    if (result.error) {
      console.log(`  Error: ${result.error}\n`);
    } else {
      console.log(`  Has Prebid.js: ${result.hasPrebid}`);
      console.log(`  Has Google Publisher Tag: ${result.hasGoogletag}`);
      
      if (result.hasPrebid && !result.hasGoogletag) {
        console.log(`  >>> FOUND: Uses Prebid.js without Google Publisher Tag <<<`);
      }
      console.log('');
    }
  }
  
  // Summary
  console.log('Summary:');
  const prebidOnlySites = results.filter(r => r.hasPrebid && !r.hasGoogletag && !r.error);
  if (prebidOnlySites.length > 0) {
    console.log('\nSites using Prebid.js without Google Publisher Tag:');
    prebidOnlySites.forEach(site => console.log(`- ${site.url}`));
  } else {
    console.log('\nNo sites found using Prebid.js without Google Publisher Tag.');
  }
  
  const prebidWithGPT = results.filter(r => r.hasPrebid && r.hasGoogletag && !r.error);
  if (prebidWithGPT.length > 0) {
    console.log('\nSites using both Prebid.js and Google Publisher Tag:');
    prebidWithGPT.forEach(site => console.log(`- ${site.url}`));
  }
  
  const errorSites = results.filter(r => r.error);
  if (errorSites.length > 0) {
    console.log('\nSites with errors:');
    errorSites.forEach(site => console.log(`- ${site.url}: ${site.error}`));
  }
}

// Run the check
checkWebsites().catch(console.error);