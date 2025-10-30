import Anthropic from "@anthropic-ai/sdk";

async function testModels() {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    console.error("❌ ANTHROPIC_API_KEY not set");
    process.exit(1);
  }

  const anthropic = new Anthropic({ apiKey });

  const modelsToTest = [
    "claude-3-haiku-20240307",
    "claude-3-sonnet-20240229",
    "claude-3-opus-20240229",
    "claude-3-5-sonnet-20240620",
    "claude-3-5-sonnet-20241022",
  ];

  console.log("Testing which models are available...\n");

  for (const model of modelsToTest) {
    try {
      console.log(`Testing ${model}...`);
      const message = await anthropic.messages.create({
        model,
        max_tokens: 10,
        messages: [{ role: "user", content: "Hi" }],
      });
      console.log(`✅ ${model} - WORKS\n`);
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
