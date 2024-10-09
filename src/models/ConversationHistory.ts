import mongoose from "mongoose";

// Define the message schema
const MessageSchema = new mongoose.Schema({
  sender: {
    type: String,
    enum: ["model", "user"],
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

// Define the conversation history schema for each phone number
const ConversationHistorySchema = new mongoose.Schema({
  phoneNumber: {
    type: String,
    required: true,
    unique: true,
  },
  messages: [MessageSchema], // Array of messages for this phone number
});

// Create and export the ConversationHistory model
const ConversationHistory = mongoose.model(
  "ConversationHistory",
  ConversationHistorySchema
);

export default ConversationHistory;
