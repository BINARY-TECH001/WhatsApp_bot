import {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} from "@google/generative-ai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
// Check if the API key is missing
if (!GEMINI_API_KEY) {
  console.warn(
    "Gemini API Key is Missing, AI responses will not be available."
  );
}

const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null; // Initialize AI only if the key is available
export const model = genAI
  ? genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      safetySettings: Object.values(HarmCategory).map((category) => ({
        category,
        threshold: HarmBlockThreshold.BLOCK_NONE,
      })),
    })
  : null;

// Helper function to generate AI message
const generateAIMessage = async (
  prompt: string,
  fallbackMessage = "AI model is not initialized."
) => {
  if (!model) {
    return fallbackMessage;
  }

  try {
    const result = await model.generateContent(prompt);
    // console.log(result.response.text());
    return result.response.text();
  } catch (error) {
    console.error("Error getting AI message:", error);
    return fallbackMessage;
  }
};

export default generateAIMessage;
