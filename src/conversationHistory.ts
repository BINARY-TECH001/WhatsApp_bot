import ConversationHistory from "./models/ConversationHistory";

interface MessageType {
  sender: "model" | "user";
  text: string;
}

// Save a new message to the conversation history for a specific phone number
const saveMessage = async (phoneNumber: string, message: MessageType) => {
  try {
    const conversation = await ConversationHistory.findOne({
      phoneNumber,
    });
    if (conversation) {
      conversation.messages.push(message);
      await conversation.save();
    } else {
      await ConversationHistory.create({
        phoneNumber,
        messages: [message],
      });
    }
  } catch (error) {
    console.error("Failed to save message:", error);
  }
};

// Function to get conversation history for a specific contact (e.g., girlfriend or others)
const getConversationHistory = async (phoneNumber: string) => {
  try {
    const conversation = await ConversationHistory.findOne({ phoneNumber });
    return conversation ? conversation.messages : [];
  } catch (error) {
    console.error("Failed to get conversation history:", error);
    return [];
  }
};

export { saveMessage, getConversationHistory };
