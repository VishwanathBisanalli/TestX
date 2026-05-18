import Groq from 'groq-sdk';
import dotenv from 'dotenv';
dotenv.config();

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

async function main() {
  try {
    const list = await groq.models.list();
    const visionModels = list.data.filter(m => m.id.toLowerCase().includes("vision") || m.id.toLowerCase().includes("scout"));
    console.log(JSON.stringify(visionModels, null, 2));
  } catch (err) {
    console.error(err);
  }
}

main();
