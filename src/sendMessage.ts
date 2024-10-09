import { Client } from "whatsapp-web.js";

const sanitizeNumber = (number: string): string => {
  // Remove any non-digit characters from the number
  let sanitizedNumber = number.replace(/\D/g, "");

  // Add "@c.us"
  sanitizedNumber += "@c.us";

  return sanitizedNumber;
};

const sendMessage = async (client: Client, number: string, message: string) => {
  const sanitizedNumber = sanitizeNumber(number);
  try {
    const response = await client.sendMessage(sanitizedNumber, message); // Await the message sending
    if (response.id.fromMe) {
      console.log(`Message sent to ${sanitizedNumber}: ${response.id.id}`);
    }
  } catch (error) {
    console.error(`Failed to send message to ${sanitizedNumber}:`, error);
  }
  const contact = await client.getContactById(sanitizedNumber);
  const contactName =
    contact.pushname || contact.verifiedName || contact.name || sanitizedNumber;
  console.log(`Auto Message sent to ${contactName}`);
};

export default sendMessage;
