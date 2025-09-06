import express from "express";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
dotenv.config();
import { Client, MessageTypes, RemoteAuth } from "whatsapp-web.js";
import { MongoStore } from "wwebjs-mongo";
import qrcode from "qrcode";
import mongoose from "mongoose";
import generateAIChat from "./generateAIChat";
import { saveMessage } from "./conversationHistory";
import generateAndScheduleMessagesForCrush, {
  setupDailyReset,
} from "./scheduleToMyCrushes";
// import generateAIMessage from "./generateAIMessage";
import sendEmailWithQRCode from "./sendEmailQR";
import logBotSentMessage from "./logBotSentMessage";


const app = express();
const PORT = process.env.PORT || 3000;

// Load environment variables
const GF_PHONE_NUMBER = process.env.GF_PHONE_NUMBER;
const CRUSH_PHONE_NUMBERS = process.env.CRUSH_PHONE_NUMBERS
  ? process.env.CRUSH_PHONE_NUMBERS.split(",").map((num) => num.trim())
  : [];
const OTHER_NUMBERS = process.env.OTHER_NUMBERS
  ? process.env.OTHER_NUMBERS.split(",").map((num) => num.trim())
  : [];

const AWAY_MODE_NUMBERS = [
  GF_PHONE_NUMBER,
  ...CRUSH_PHONE_NUMBERS,
  ...OTHER_NUMBERS,
]; // List of numbers to respond to in away mode

// Define the WhatsApp client for windows
// const client = new Client({
//   puppeteer: {
//     executablePath: "/usr/bin/chromium-browser",
//     args: ["--no-sandbox", "--disable-setuid-sandbox"],
//     ignoreDefaultArgs: ["--disable-extensions"],
//   },
//   authStrategy: new RemoteAuth({
//     store: new MongoStore({ mongoose: mongoose }),
//     backupSyncIntervalMs: 300000,
//   }),
// });

// Define the WhatsApp client for Mac
const client = new Client({
  puppeteer: {
    executablePath:
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
    ignoreDefaultArgs: ["--disable-extensions"],
  },
  authStrategy: new RemoteAuth({
    store: new MongoStore({ mongoose: mongoose }),
    backupSyncIntervalMs: 300000,
  }),
});

let isAuthenticated = false;
let isAwayMode = true;

// Listen for the authenticated event
client.on("authenticated", () => {
  console.log("Client is authenticated");
  isAuthenticated = true;
});

// Generate QR code for WhatsApp Web
client.on("qr", async (qr) => {
  if (!isAuthenticated) {
    const qrCodePath = `./qrcode.png`;
    try {
      await qrcode.toFile(qrCodePath, qr);
      await sendEmailWithQRCode(qrCodePath);
    } catch (error) {
      console.error("Error generating QR file:", error);
    }
  }
});

// Once authenticated
client.on("ready", async () => {
  console.log("WhatsApp Client is ready!");

  // Schedule today's messages when the client is ready
  await generateAndScheduleMessagesForCrush(client);

  // Set up daily reset to re-generate and schedule new messages at midnight
  setupDailyReset(client);
});

client.on("message_create", async (message) => {
  console.log(message);
  // Check if the message is from your number
  if (message.id.fromMe || message.fromMe) {
    try {
      if (message.body.trim() === "/away") {
        isAwayMode = true;
        await message.reply(`Away Status: ${isAwayMode}`);
        return;
      } else if (message.body.trim() === "/online") {
        isAwayMode = false;
        await message.reply(`Away Status: ${isAwayMode}`);
        return;
      }
    } catch (error) {
      console.error("Error replying to message:", error);
    }
  }
});

client.on("message", async (message) => {
  console.log("Message emitting...")
  // Check if the message is from a personal chat (not a group chat) and not status
  if (message.from.endsWith("@c.us")) {
    const senderNumber = message.from.split("@")[0]; // Extract the number before '@c.us'

    // Check if the message is older than a certain threshold (e.g., 5 minutes)
    const messageAgeInMinutes = (Date.now() / 1000 - message.timestamp) / 60;
    if (messageAgeInMinutes > 5) {
      console.log(`Skipping old message from ${senderNumber}`);
      return;
    }

    if (isAwayMode) {
      try {
        if (message.type === MessageTypes.TEXT) {
          // Save the received message to the conversation history
          await saveMessage(senderNumber, {
            sender: "user",
            text: message.body,
          });
          const fallbackMessage =
            senderNumber === GF_PHONE_NUMBER
              ? "Babe, I'm busy right now. I'll get back to you later. Okay. Love you 💖"
              : "Can't talk rn. I'll get back later.";
          const aiResponse = await generateAIChat(
            senderNumber,
            message.body,
            fallbackMessage
          );
          // const aiResponse = await generateAIMessage(
          //   `Here is a message from my contact on my WhatsApp. Please reply casually in a conversational way by letting d person think it is me and not AI. Dont use emojis:
          //   "${message.body}"`,
          //   fallbackMessage
          // );
          // Send the AI-generated response back to the sender
          await client.sendMessage(message.from, aiResponse);
        } else {
          await client.sendMessage(
            message.from,
            "Uhmm... I can only reply to text messages."
          );
        }
        await logBotSentMessage(client, message.from, senderNumber);
      } catch (error) {
        console.error("Error auto-replying message:", error);
      }
    }
  }
});

// Listen for remote session saved event
client.on("remote_session_saved", () => {
  console.log(
    "WhatsApp session has been successfully saved to the remote database."
  );
});

const startApp = async () => {
  if (!process.env.MONGODB_URI) {
    console.error("Error: MONGODB_URI environment variable is not set.");
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");
    await client.initialize();
    console.log("WhatsApp Client initialized");

    const PORT = process.env.PORT || 3000;

    // Middleware to log console output to a file
    const logFilePath = path.join(__dirname, "logs.txt");
    const logStream = fs.createWriteStream(logFilePath, { flags: "a" });
    const originalConsoleLog = console.log;
    console.log = function (...args) {
      originalConsoleLog.apply(console, args);
      logStream.write(args.join(" ") + "\n");
    };

    // Route to view logs
    app.get("/logs", (req, res) => {
      fs.readFile(logFilePath, "utf8", (err, data) => {
        if (err) {
          return res.status(500).send("Error reading logs.");
        }
        res.send(`<pre>${data}</pre>`);
      });
    });

    // Start the Express server
    app.listen(PORT, () => {
      console.log(`Express server listening on port ${PORT}`);
    });
    // app.listen(PORT, () => {
    //   console.log(`Express server listening on port ${PORT}`);
    // });
  } catch (error) {
    console.error("Error starting the app:", error);
    process.exit(1);
  }
};

startApp();

// import express from "express";
// import fs from "fs";
// import path from "path";

// ... existing code ...

// const app = express();
// const PORT = process.env.PORT || 3000;

// // Middleware to log console output to a file
// const logFilePath = path.join(__dirname, "logs.txt");
// const logStream = fs.createWriteStream(logFilePath, { flags: "a" });
// const originalConsoleLog = console.log;
// console.log = function (...args) {
//   originalConsoleLog.apply(console, args);
//   logStream.write(args.join(" ") + "\n");
// };

// // Route to view logs
// app.get("/logs", (req, res) => {
//   fs.readFile(logFilePath, "utf8", (err, data) => {
//     if (err) {
//       return res.status(500).send("Error reading logs.");
//     }
//     res.send(`<pre>${data}</pre>`);
//   });
// });

// // Start the Express server
// app.listen(PORT, () => {
//   console.log(`Express server listening on port ${PORT}`);
// });
