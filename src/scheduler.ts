import schedule from "node-schedule";
import { Client } from "whatsapp-web.js";
import sendMessage from "./sendMessage";

// Define the type for schedule objects
export interface MessageSchedule {
  time: string; // The time in HH:MM format
  message: string; // The message to send
}

// Function to schedule messages for multiple numbers with different times and messages
const scheduleMessages = (
  client: Client,
  numbers: string[], // Array of phone numbers
  schedules: MessageSchedule[] // Array of schedules containing time and message
): void => {
  schedules.forEach((scheduleItem) => {
    const { time, message } = scheduleItem;
    const [hour, minute] = time.split(":");

    // Loop through each number and schedule the message
    numbers.forEach((number) => {
      schedule.scheduleJob(
        { hour: parseInt(hour), minute: parseInt(minute) },
        async () => {
          await sendMessage(client, number, message); // Send the message at the specified time
        }
      );
    });
  });

  // Display the first 3 numbers and add "..." if more than 3 numbers
  const displayedNumbers =
    numbers.length > 3
      ? `${numbers.slice(0, 3).join(", ")} and ${numbers.length - 3} more`
      : numbers.join(", ");

  console.log(
    `Message scheduler is set up for the following numbers: ${displayedNumbers}`
  );
};

export default scheduleMessages;
