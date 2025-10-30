import Anthropic from "@anthropic-ai/sdk";

async function testModels() {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    console.error("❌ ANTHROPIC_API_KEY not set");
    process.exit(1);
  }

  const anthropic = new Anthropic({ apiKey });

  // Modelos v4 que deberías tener según tu screenshot
  const modelsToTest = [
    "claude-opus-4-20250514",
    "claude-sonnet-4-20250514",
    "claude-4-opus-20250514",
    "claude-4-sonnet-20250514",
    "claude-opus-4",
    "claude-sonnet-4",
    "claude-4-opus",
    "claude-4-sonnet",
    "claude-3-haiku-20240307", // Este ya sabemos que funciona
  ];

  console.log("Testing Claude 4.x models...\n");

  for (const model of modelsToTest) {
    try {
      console.log(`Testing ${model}...`);
      const message = await anthropic.messages.create({
        model,
        max_tokens: 10,
        messages: [{ role: "user", content: "Hi" }],
      });
      console.log(`✅ ${model} - WORKS!\n`);
      break; // Si encontramos uno que funciona, lo usamos
    } catch (error: any) {
      if (error.status === 404) {
        console.log(`❌ ${model} - NOT AVAILABLE (404)\n`);
      } else {
        console.log(`⚠️  ${model} - ERROR: ${error.message}\n`);
      }
    }
  }
}

testModels();
