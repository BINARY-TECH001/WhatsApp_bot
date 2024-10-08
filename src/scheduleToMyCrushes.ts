import schedule from "node-schedule";
import scheduleMessages, { type MessageSchedule } from "./scheduler";
import generateAIMessage from "./generateAIMessage";
import { Client } from "whatsapp-web.js";
import fs from "fs";
import path from "path";

const CRUSH_PHONE_NUMBERS = process.env.CRUSH_PHONE_NUMBERS
  ? process.env.CRUSH_PHONE_NUMBERS.split(",").map((num) => num.trim())
  : [];
const GF_PHONE_NUMBER = process.env.GF_PHONE_NUMBER;

// Path for the previous schedules file
const previousSchedulesPath = path.join(__dirname, "previousSchedules.json");

// Function to load previous schedules
const loadPreviousSchedules = async (): Promise<MessageSchedule[]> => {
  try {
    if (fs.existsSync(previousSchedulesPath)) {
      const data = await fs.promises.readFile(previousSchedulesPath, "utf-8");
      return JSON.parse(data);
    }
    return []; // Return an empty array if the file doesn't exist
  } catch (error) {
    console.error("Failed to load previous schedules:", error);
    return [];
  }
};

// Function to save current schedules
const saveCurrentSchedules = async (schedules: MessageSchedule[]) => {
  try {
    await fs.promises.writeFile(
      previousSchedulesPath,
      JSON.stringify(schedules, null, 2)
    );
  } catch (error) {
    console.error("Failed to save current schedules:", error);
  }
};

const clearPreviousSchedules = async () => {
  try {
    await fs.promises.unlink(previousSchedulesPath);
    console.log("Previous schedules cleared.");
  } catch (error) {
    console.error("Failed to clear previous schedules:", error);
  }
};

// Function to dynamically generate new messages and schedule them
const generateAndScheduleMessagesForCrush = async (client: Client) => {
  const phoneNumbers = [...CRUSH_PHONE_NUMBERS];
  // Check if the girlfriend's phone number exists and add it to the schedule
  if (GF_PHONE_NUMBER) {
    phoneNumbers.push(GF_PHONE_NUMBER);
  } else {
    console.warn("Girlfriend's phone number is not set in the environment.");
  }

  if (phoneNumbers.length === 0) {
    console.warn("No phone numbers found in the environment.");
    return;
  }

  // Define prompts for different times
  const prompts = {
    "01:00":
      "Compose a short, sweet WhatsApp message that says 'I’m thinking about. sleep well' Make it warm, affectionate, and add a couple of relevant emoji(s).",
    "06:00":
      "Here are some examples of good morning messages: 'Good morning! Hope you have a fantastic day 😊', 'Rise and shine! Have a wonderful day.' Now generate a similar good morning message for someone close to me. Don't mention name or put a space for name",
    "19:00":
      "Write a warm, caring message asking someone how their day was and expressing that you're thinking about them. Keep it personal but not too formal. Dont put name neither put placeholder for name",
  };

  // Define fallback messages for each time in case AI fails
  const fallbackMessages = {
    "01:00": "Just thinking about you, hope you're having a peaceful night 😊.",
    "06:00":
      "Good morning! Hope your day is as amazing as you are 🌞💖. Have a blessed day!",
    "19:00": "Hey, just checking in. Hope your day wasn’t too stressful 💆‍♀️.",
  };

  // Load previous schedules to avoid generating duplicates
  const previousSchedules = await loadPreviousSchedules();
  const schedules: MessageSchedule[] = [];

  // Generate AI messages and prepare schedule entries only for those that haven't been sent before
  for (const [time, prompt] of Object.entries(prompts)) {
    if (!previousSchedules.find((schedule) => schedule.time === time)) {
      const message = await generateAIMessage(
        prompt,
        fallbackMessages[time as keyof typeof prompts]
      ); // Await the AI-generated message
      schedules.push({ time, message }); // Add the time and message to the schedule
    }
  }

  // Clear any existing jobs before scheduling new ones
  schedule.gracefulShutdown().then(async () => {
    scheduleMessages(client, phoneNumbers, schedules);
    await saveCurrentSchedules([...previousSchedules, ...schedules]);
  });
};

// Daily reset job to generate new prompts and schedule new messages at midnight
export const setupDailyReset = (client: Client) => {
  // Schedule a job to run every day at midnight (00:00) to refresh the scheduler
  schedule.scheduleJob("0 0 * * *", async () => {
    console.log("Resetting and generating new messages for today...");
    await clearPreviousSchedules(); // Clear previous schedules
    await generateAndScheduleMessagesForCrush(client);
  });
};

export default generateAndScheduleMessagesForCrush;
