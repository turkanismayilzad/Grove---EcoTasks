import nodemailer from 'nodemailer';

// SMTP is configured via env (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM).
// Without SMTP config the OTP is printed to the server log instead — useful for
// local/dev where no mail account exists.
let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

export async function sendOtpEmail(to, otp) {
  if (!transporter) {
    console.log(`[mailer] SMTP not configured — OTP for ${to}: ${otp}`);
    return;
  }
  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'Grove <no-reply@grove.app>',
    to,
    subject: 'Grove — şifrə bərpası kodu',
    text: `Şifrə bərpası kodun: ${otp}\n\nKod 10 dəqiqə ərzində etibarlıdır. Əgər bu istəyi sən göndərməmisənsə, bu məktubu nəzərə alma.`,
    html: `<div style="font-family:sans-serif;max-width:420px">
      <h2 style="color:#16a34a">🌿 Grove</h2>
      <p>Şifrə bərpası kodun:</p>
      <p style="font-size:32px;font-weight:bold;letter-spacing:6px">${otp}</p>
      <p style="color:#64748b;font-size:13px">Kod 10 dəqiqə ərzində etibarlıdır. Əgər bu istəyi sən göndərməmisənsə, bu məktubu nəzərə alma.</p>
    </div>`,
  });
}
