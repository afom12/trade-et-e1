const fs = require("fs");
const path = require("path");

const url = "https://marketplace.anka.africa/en/categories/food-1";

async function run() {
  console.log("Fetching url:", url);
  try {
    const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
    const cmd = `curl.exe -s -L -H "User-Agent: ${userAgent}" "${url}"`;
    const { execSync } = require("child_process");
    const html = execSync(cmd, { encoding: "utf-8", maxBuffer: 10 * 1024 * 1024 });
    console.log("Fetched HTML length:", html.length);
    
    const blocks = html.split('class="plp-card product-card-item"');
    console.log("Found card blocks:", blocks.length - 1);
    
    for (let i = 1; i <= Math.min(3, blocks.length - 1); i++) {
      const cardHtml = blocks[i];
      
      const urlMatch = /data-url="([^"]+)"/.exec(cardHtml);
      const productUrl = urlMatch ? urlMatch[1] : "";
      
      const imgMatch = /class="plp-card__img"[^>]*src="([^"]+)"/.exec(cardHtml);
      const webpMatch = /srcset="([^"]+\.webp)"/.exec(cardHtml);
      const image = webpMatch ? webpMatch[1] : (imgMatch ? imgMatch[1] : "");
      
      const titleMatch = /class="plp-card__name"[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/.exec(cardHtml);
      const title = titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : "";
      
      const sellerMatch = /class="plp-card__seller"[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/.exec(cardHtml);
      const seller = sellerMatch ? sellerMatch[1].replace(/<[^>]*>/g, '').trim() : "";
      
      const priceMatch = /class="plp-card__price-current"[^>]*>([\s\S]*?)<\/span>/.exec(cardHtml);
      const price = priceMatch ? priceMatch[1].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() : "";

      console.log(`Card #${i}:`, { title, price, image, seller, productUrl });
    }
  } catch (err) {
    console.error("Scrape error:", err);
  }
}

run();
