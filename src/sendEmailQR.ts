import nodemailer from "nodemailer";

let lastEmailSentTime: number | null = null; // Track the last email sent time

// Function to send email
const sendEmailWithQRCode = async (qrCodePath: string) => {
  const currentTime = Date.now();
  const emailCooldown = 5 * 60 * 1000; // 5 minutes in milliseconds

  // Check if an email was sent within the last 5 minutes
  if (lastEmailSentTime && currentTime - lastEmailSentTime < emailCooldown) {
    console.log("Email already sent recently. Skipping sending another email.");
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    service: "Gmail",
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.APP_PASSWORD,
    },
  });

  const mailOptions = {
    // from: process.env.EMAIL_USER,
    from: process.env.EMAIL_USER,
    to: process.env.RECEIVER_EMAIL,
    subject: "Your WhatsApp QR Code",
    text: "Please find the attached QR code to log in to WhatsApp.",
    attachments: [
      {
        filename: "qrcode.png",
        path: qrCodePath,
      },
    ],
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log("QR code email sent successfully.");
    lastEmailSentTime = currentTime; // Update the last email sent time
  } catch (error) {
    console.error("Error sending QR code email:", error);
    process.exit(1);
  }
};

export default sendEmailWithQRCode;
