import { Client } from "whatsapp-web.js";

const logBotSentMessage = async (
  client: Client,
  messageFrom: string,
  senderNumber: string
) => {
  try {
    const contact = await client.getContactById(messageFrom);
    const contactName =
      contact.pushname || contact.verifiedName || contact.name;
    console.log(`Auto Message sent to ${contactName}`);
  } catch (error) {
    console.log(`Auto Message sent to ${senderNumber}`);
  }
};

export default logBotSentMessage;
