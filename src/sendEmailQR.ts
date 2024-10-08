import nodemailer from "nodemailer";

// Function to send email
const sendEmailWithQRCode = async (qrCodePath: string) => {
  const transporter = nodemailer.createTransport({
    host: "smtp-mail.outlook.com",
    service: "Outlook365",
    port: 587,
    tls: {
      ciphers: "SSLv3",
      rejectUnauthorized: false,
    },
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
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
  } catch (error) {
    console.error("Error sending QR code email:", error);
    process.exit(1);
  }
};

export default sendEmailWithQRCode;
