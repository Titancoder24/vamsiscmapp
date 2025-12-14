/**
 * Utility helpers to safely extract JSON payloads from AI model responses.
 * Models sometimes wrap JSON in markdown code fences or add prose around it.
 * These helpers attempt to normalize the response and parse it reliably.
 */

/**
 * Strip common markdown code fences and trim whitespace.
 * @param {string} raw
 * @returns {string}
 */
function stripCodeFences(raw = "") {
  if (!raw) return "";
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  }
  return cleaned;
}

/**
 * Attempt to parse JSON from an AI response string.
 * Falls back to extracting the first JSON object/array found in the text.
 * @param {string} raw
 * @returns {any}
 */
function parseJSONResponse(raw = "") {
  if (!raw || typeof raw !== "string") {
    throw new Error("AI response is empty or invalid");
  }

  const cleaned = stripCodeFences(raw);

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    const fallbackMatch = cleaned.match(/[{[][\s\S]*[\]}]/);
    if (fallbackMatch) {
      return JSON.parse(fallbackMatch[0]);
    }
    throw error;
  }
}

module.exports = {
  parseJSONResponse,
};


