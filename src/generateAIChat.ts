import { model } from "./generateAIMessage";
import { saveMessage, getConversationHistory } from "./conversationHistory";

const generateAIChat = async (
  phoneNumber: string,
  userMessage: string,
  fallback = "Please I'll get back to you soon"
) => {
  if (!model) return fallback;
  // Load the specific conversation history for the contact
  const conversationHistory = await getConversationHistory(phoneNumber);

  const historyForAI = conversationHistory.map((message) => ({
    role: message.sender, // Map sender to role
    parts: [{ text: message.text }],
  }));

  // Add the user's new message to the history
  // conversationHistory.push({ role: "user", parts: [{ text: userMessage }] });

  // Initialize the chat with the conversation history
  const chat = model.startChat({ history: historyForAI });

  try {
    // Send the user's message to the AI and get a response
    const result = await chat.sendMessage(
      `Here is a message from a contact on my WhatsApp. Please reply casually and not like an AI: ${userMessage}`
    );

    // Add the AI's response to the conversation history
    const aiResponse = result.response.text();

    // Save the updated history back to the file
    await saveMessage(phoneNumber, { sender: "model", text: aiResponse });
    return aiResponse;
  } catch (error) {
    console.error("AI chat failed:", error);
    return fallback;
  }
};

export default generateAIChat;
