import sharp from 'sharp';
import { createGeminiAdapter } from '../server/agents/gemini.js';

const adapter = createGeminiAdapter();
if (!adapter) {
  console.error('Set GEMINI_API_KEY (and optional GEMINI_MODEL) to run this live Gemini smoke test.');
  process.exit(2);
}

const drawing = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#FFFFFF"/><rect x="42" y="26" width="44" height="84" rx="10" fill="#1947FF"/><rect x="54" y="16" width="20" height="12" fill="#161616"/></svg>'
);
const jpeg = await sharp(drawing).jpeg().toBuffer();
const dataUrl = `data:image/jpeg;base64,${jpeg.toString('base64')}`;

const visual = await adapter.vision(dataUrl);
const semantic = await adapter.compare(
  { name: 'Blue water bottle', description: 'Blue insulated bottle with black cap', brand: '', color: 'blue' },
  { name: 'Steel bottle', description: 'Blue bottle with dark lid', brand: '', color: 'blue' }
);

console.log(`Validated live Gemini model: ${adapter.model}`);
console.log(JSON.stringify({ visual, semantic }, null, 2));
