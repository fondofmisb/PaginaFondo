import nodemailer from "nodemailer";

/** Envía correos desde el Gmail del fondo con una contraseña de aplicación. */
export function mailer() {
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  return nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
}

export function layout(title: string, body: string, cta?: { href: string; label: string }) {
  return `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#18221F">
  <h2 style="color:#0F6B57">${title}</h2>${body}
  ${cta ? `<p><a href="${cta.href}" style="background:#0F6B57;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;display:inline-block">${cta.label}</a></p>` : ""}
  <p style="color:#5E6B67;font-size:12px">FMISB · Puedes apagar estos recordatorios en Mi perfil.</p></div>`;
}
