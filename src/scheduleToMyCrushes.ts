import schedule from "node-schedule";
import scheduleMessages, { type MessageSchedule } from "./scheduler";
import generateAIMessage from "./generateAIMessage";
import { Client } from "whatsapp-web.js";
import Schedule from "./models/Schedule";

const CRUSH_PHONE_NUMBERS = process.env.CRUSH_PHONE_NUMBERS
  ? process.env.CRUSH_PHONE_NUMBERS.split(",").map((num) => num.trim())
  : [];
const GF_PHONE_NUMBER = process.env.GF_PHONE_NUMBER;

// Function to load previous schedules
const loadPreviousSchedules = async (): Promise<MessageSchedule[]> => {
  try {
    const previousSchedules = await Schedule.find();
    return previousSchedules;
  } catch (error) {
    console.error("Failed to load previous schedules from MongoDB:", error);
    return [];
  }
};

const saveCurrentSchedules = async (schedules: MessageSchedule[]) => {
  try {
    // Insert each schedule into MongoDB
    for (const schedule of schedules) {
      const newSchedule = new Schedule(schedule);
      await newSchedule.save();
    }
  } catch (error) {
    console.error("Failed to save current schedules to MongoDB:", error);
  }
};

const clearPreviousSchedules = async () => {
  try {
    await Schedule.deleteMany(); // Remove all previous schedules
    console.log("Previous schedules cleared from MongoDB.");
  } catch (error) {
    console.error("Failed to clear previous schedules from MongoDB:", error);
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

  try {
    // Clear any existing jobs before scheduling new ones
    await schedule.gracefulShutdown();
    scheduleMessages(client, phoneNumbers, schedules);
    await saveCurrentSchedules([...previousSchedules, ...schedules]);
  } catch (error) {
    console.error("Error during graceful shutdown:", error);
  }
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
