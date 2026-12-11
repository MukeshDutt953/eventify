const nodemailer = require('nodemailer');

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

let transporter = null;

const getTransporter = () => {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;

  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }
  return transporter;
};

exports.sendRegistrationEmail = async (d) => {
  const t = getTransporter();
  if (!t) {
    console.warn(`[email] Confirmation to ${d.to} NOT sent: SMTP is not configured`);
    return { sent: false };
  }

  const text = [
    `Hi ${d.name},`,
    '',
    `You are registered for ${d.eventName}.`,
    `Registration ID: ${d.registrationId}`,
    `Ticket: ${d.ticketName}`,
    `Date: ${d.date}`,
    `Venue: ${d.venue}`,
    '',
    'Please keep this email for your records.',
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto">
      <h2 style="color:#4f46e5">Registration confirmed</h2>
      <p>Hi ${esc(d.name)}, you are registered for <b>${esc(d.eventName)}</b>.</p>
      <table cellpadding="6" style="border-collapse:collapse">
        <tr><td><b>Registration ID</b></td><td>${esc(d.registrationId)}</td></tr>
        <tr><td><b>Ticket</b></td><td>${esc(d.ticketName)}</td></tr>
        <tr><td><b>Date</b></td><td>${esc(d.date)}</td></tr>
        <tr><td><b>Venue</b></td><td>${esc(d.venue)}</td></tr>
      </table>
      <p>Please keep this email for your records.</p>
    </div>`;

  await t.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: d.to,
    subject: `Registration confirmed: ${d.eventName}`,
    text,
    html,
  });
  return { sent: true };
};