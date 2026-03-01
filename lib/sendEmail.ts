import nodemailer from "nodemailer";

type SendMailInput = {
  to: string;
  from: string;
  subject: string;
  message: string;
};

export async function sendEmail({ to, from, subject, message }: SendMailInput) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL,
      pass: process.env.GENPASSWORD,
    },
  });

  await transporter.sendMail({
    to,
    from,
    subject,
    text: message,
    html: message,
  });
}

