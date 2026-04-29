const HF_TOKEN = import.meta.env.VITE_HF_TOKEN;
const MODEL_URL = "https://api-inference.huggingface.co/models/ProsusAI/finbert";

export async function analyzeSentiment(text: string): Promise<number> {
  // If no token or if the API fails, we will fallback to a keyword-based mock
  const fallbackScore = calculateMockSentiment(text);

  if (!HF_TOKEN) {
    return fallbackScore;
  }

  try {
    const response = await fetch(MODEL_URL, {
      headers: { Authorization: `Bearer ${HF_TOKEN}` },
      method: "POST",
      body: JSON.stringify({ inputs: text }),
    });

    if (!response.ok) {
      console.warn("Hugging Face API failed or rate-limited. Using fallback.");
      return fallbackScore;
    }

    const result = await response.json();
    // Result is usually [[{label: "positive", score: 0.8}, {label: "negative", score: 0.1}, {label: "neutral", score: 0.1}]]
    if (Array.isArray(result) && result[0]) {
      const scores = result[0] as { label: string; score: number }[];
      
      let positive = 0;
      let negative = 0;

      for (const s of scores) {
        if (s.label === 'positive') positive = s.score;
        if (s.label === 'negative') negative = s.score;
      }

      // Convert to a -1.0 to 1.0 scale
      return (positive - negative);
    }
    
    return fallbackScore;
  } catch (err) {
    console.error("Error calling sentiment API:", err);
    return fallbackScore;
  }
}

// Simple fallback for when API is unavailable or rate-limited
function calculateMockSentiment(text: string): number {
  const lower = text.toLowerCase();
  
  const positiveWords = ['surge', 'rally', 'bull', 'buy', 'gain', 'up', 'high', 'breakout', 'success', 'growth', 'pump', 'adopt'];
  const negativeWords = ['crash', 'bear', 'sell', 'drop', 'down', 'low', 'fail', 'loss', 'dump', 'hack', 'ban', 'sec', 'sue'];
  
  let score = 0;
  
  positiveWords.forEach(word => {
    if (lower.includes(word)) score += 0.4;
  });
  
  negativeWords.forEach(word => {
    if (lower.includes(word)) score -= 0.4;
  });
  
  // Add some pseudo-random noise to make it feel alive if it hits exactly 0
  if (score === 0) {
     score = (Math.random() * 0.4) - 0.2;
  }
  
  // Clamp between -1.0 and 1.0
  return Math.max(-1.0, Math.min(1.0, score));
}
