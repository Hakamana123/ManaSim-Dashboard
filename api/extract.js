export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { text, model } = req.body;

  if (!text || text.length < 100) {
    return res.status(400).json({ error: "Insufficient text provided" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "OPENAI_API_KEY not configured" });
  }

  // Truncate to first ~30k tokens worth of text (roughly 120k chars)
  // Annual reports front-load the useful data in chairman's letter + financial highlights
  const truncatedText = text.slice(0, 120000);

  const systemPrompt = `You are a financial data extraction assistant. Given text from a company's annual report, extract the following fields. Return ONLY valid JSON with no markdown backticks, no preamble, no explanation.

Required JSON structure:
{
  "name": "Company legal name",
  "ticker": "Exchange: TICKER (e.g. ASX: WOW)",
  "revenue": "Annual revenue with currency (e.g. A$64.3B)",
  "employees": "Employee count (e.g. ~200,000)",
  "industry": "Primary industry sector",
  "marketPosition": "Market share, store count, competitive position — one sentence",
  "strategicContext": "Key strategic challenges or priorities mentioned — one sentence",
  "competitors": "Named competitors if mentioned"
}

If a field cannot be determined from the text, set its value to an empty string "". Do not guess or fabricate data.`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Extract company information from this annual report text:\n\n${truncatedText}` },
        ],
        temperature: 0.1,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      return res.status(response.status).json({ error: err.error?.message || "OpenAI API error" });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    // Parse the JSON response, stripping any markdown fences
    const cleaned = content.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    return res.status(200).json({
      company: parsed,
      model: model || "gpt-4o-mini",
      inputTokens: data.usage?.prompt_tokens,
      outputTokens: data.usage?.completion_tokens,
      cost: estimateCost(model || "gpt-4o-mini", data.usage?.prompt_tokens, data.usage?.completion_tokens),
    });
  } catch (err) {
    console.error("Extraction error:", err);
    return res.status(500).json({ error: err.message || "Extraction failed" });
  }
}

function estimateCost(model, inputTokens, outputTokens) {
  const rates = {
    "gpt-4o-mini": { input: 0.15, output: 0.6 },
    "gpt-4o": { input: 2.5, output: 10 },
    "gpt-4-turbo": { input: 10, output: 30 },
  };
  const rate = rates[model] || rates["gpt-4o-mini"];
  const cost = ((inputTokens || 0) / 1_000_000) * rate.input + ((outputTokens || 0) / 1_000_000) * rate.output;
  return `$${cost.toFixed(4)}`;
}
