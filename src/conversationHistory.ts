import fs from "fs";
import path from "path";

const historyFilePath = path.join(__dirname, "conversationHistory.json");

interface ConversationHistory {
  [phoneNumber: string]: MessageType[];
}

interface MessageType {
  sender: "model" | "user";
  text: string;
}

const loadConversationHistory = async (): Promise<ConversationHistory> => {
  try {
    if (fs.existsSync(historyFilePath)) {
      const data = await fs.promises.readFile(historyFilePath, "utf-8");
      return JSON.parse(data);
    }
    return {}; // Return an empty object if the file doesn't exist
  } catch (error) {
    console.error("Failed to load conversation history:", error);
    return {};
  }
};

// Save a new message to the conversation history for a specific phone number
const saveMessage = async (phoneNumber: string, message: MessageType) => {
  try {
    const history = await loadConversationHistory();
    if (!history[phoneNumber]) {
      history[phoneNumber] = [];
    }
    history[phoneNumber].push(message);
    await fs.promises.writeFile(
      historyFilePath,
      JSON.stringify(history, null, 2)
    );
  } catch (error) {
    console.error("Failed to save message:", error);
  }
};

// Function to get conversation history for a specific contact (e.g., girlfriend or others)
const getConversationHistory = async (phoneNumber: string) => {
  try {
    const history = await loadConversationHistory();
    return history[phoneNumber] || [];
  } catch (error) {
    console.error("Failed to get conversation history:", error);
    return [];
  }
};

export { saveMessage, getConversationHistory };
