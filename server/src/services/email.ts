import { courierLabel, orderTotal } from '@/lib/admin';
import { WHATSAPP_NUMBER, WHATSAPP_URL } from '@/lib/contact';
import { formatIDR } from '@/lib/format';
import { itemLabel } from '@/lib/options';
import type { StoredOrder } from '../models/order.ts';
import { orderLink } from '../utils/links.ts';

type Mail = { to: string; name?: string; subject: string; html: string; link: string };

const NOT_DELIVERABLE = /@(example\.(com|net|org)|[^@\s]+\.test)$/i;

const C = { page: '#f3f1ec', card: '#fbfaf7', line: '#d9d4ca', ink: '#171512', ink2: '#4b463e', ash: '#6e685e', cherry: '#8c2a1b' };
const SANS = "'Instrument Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
const HEADING = "'Bricolage Grotesque', 'Instrument Sans', system-ui, sans-serif";

export async function send(mail: Mail) {
  const key = process.env.BREVO_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from || NOT_DELIVERABLE.test(mail.to)) {
    console.log(`[email not sent] to ${mail.to}: ${mail.subject}: ${mail.link}`);
    return;
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json', 'api-key': key },
    body: JSON.stringify({
      sender: { email: from, name: process.env.MAIL_FROM_NAME || 'Gustavo Coffee Roastery' },
      to: [{ email: mail.to, ...(mail.name && { name: mail.name }) }],
      subject: mail.subject,
      htmlContent: mail.html,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Brevo refused the email to ${mail.to}: ${res.status} ${await res.text().catch(() => '')}`);
  console.log(`[email sent] to ${mail.to}: ${mail.subject}`);
}

export const sendLater = (mail: Mail) => void send(mail).catch((e) => console.error(e));

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const p = (html: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${C.ink2}">${html}</p>`;

const button = (href: string, label: string) =>
  `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 24px"><tr><td style="background:${C.ink};border-radius:4px">` +
  `<a href="${esc(href)}" style="display:inline-block;padding:14px 22px;font-family:${SANS};font-size:16px;font-weight:600;color:${C.page};text-decoration:none">${esc(label)}</a>` +
  `</td></tr></table>`;

function layout(heading: string, body: string) {
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(heading)}</title></head>` +
    `<body style="margin:0;padding:0;background:${C.page}">` +
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.page}"><tr><td align="center" style="padding:32px 16px">` +
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:${C.card};border:1px solid ${C.line};border-radius:4px">` +
    `<tr><td style="padding:32px 28px;font-family:${SANS};color:${C.ink}">` +
    `<p style="margin:0 0 24px;font-family:${HEADING};font-size:15px;font-weight:600;letter-spacing:0.02em;color:${C.ink}">Gustavo Coffee Roastery</p>` +
    `<h1 style="margin:0 0 16px;font-family:${HEADING};font-size:28px;line-height:1.15;font-weight:600;color:${C.ink}">${esc(heading)}</h1>` +
    body +
    `<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid ${C.line};font-size:14px;line-height:1.6;color:${C.ash}">` +
    `Questions? WhatsApp us at <a href="${WHATSAPP_URL}" style="color:${C.cherry}">${esc(WHATSAPP_NUMBER)}</a>.</p>` +
    `</td></tr></table></td></tr></table></body></html>`
  );
}

function lines(o: StoredOrder) {
  const rows = o.lines
    .map(
      (l) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:15px;line-height:1.5;color:${C.ink}">` +
        `${esc(l.name)}<br><span style="color:${C.ash}">${esc(itemLabel(l.size, l.grind))}, qty ${l.qty}</span></td>` +
        `<td align="right" style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:15px;color:${C.ink};white-space:nowrap">${formatIDR(l.price * l.qty)}</td></tr>`,
    )
    .join('');
  const ship = o.shipping
    ? `<tr><td style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:15px;line-height:1.5;color:${C.ink}">Shipping<br><span style="color:${C.ash}">${esc(courierLabel(o.shipping))}</span></td>` +
      `<td align="right" style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:15px;color:${C.ink};white-space:nowrap">${formatIDR(o.shipping.cost)}</td></tr>`
    : '';
  const total = orderTotal(o);
  return (
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px">${rows}${ship}` +
    `<tr><td style="padding:12px 0 0;font-size:16px;font-weight:600;color:${C.ink}">Total</td>` +
    `<td align="right" style="padding:12px 0 0;font-size:16px;font-weight:600;color:${C.ink}">${formatIDR(total)}</td></tr></table>`
  );
}

const firstName = (o: StoredOrder) => (o.address?.name ?? o.customer.name).trim().split(/\s+/)[0];

export function orderReceived(o: StoredOrder) {
  if (!o.email || o.sample) return;
  const link = orderLink(o.id);
  sendLater({
    to: o.email,
    name: o.address?.name,
    subject: `Order ${o.id}: waiting for payment`,
    link,
    html: layout(
      'We’ve got your order',
      p(`Hi ${esc(firstName(o))}, thanks for ordering. Order <strong style="color:${C.ink}">${esc(o.id)}</strong> is waiting for payment.`) +
        p('If the payment window closed before you finished, you can pay from your order page.') +
        button(link, 'View order and pay') +
        lines(o) +
        p('We’ll email you again once the payment comes through.'),
    ),
  });
}

export function paymentReceived(o: StoredOrder) {
  if (!o.email || o.sample) return;
  const link = orderLink(o.id);
  sendLater({
    to: o.email,
    name: o.address?.name,
    subject: `Order ${o.id}: payment received`,
    link,
    html: layout(
      'Payment received',
      p(`Thanks, ${esc(firstName(o))}. We’ve received your payment for order <strong style="color:${C.ink}">${esc(o.id)}</strong>.`) +
        p('You can check where it is any time from your order page.') +
        button(link, 'View your order') +
        lines(o),
    ),
  });
}

export function orderShipped(o: StoredOrder) {
  if (!o.email || o.sample) return;
  const link = orderLink(o.id);
  sendLater({
    to: o.email,
    name: o.address?.name,
    subject: `Order ${o.id}: shipped`,
    link,
    html: layout(
      'Your coffee is on its way',
      p(`Hi ${esc(firstName(o))}, order <strong style="color:${C.ink}">${esc(o.id)}</strong> has left the roastery.`) +
        (o.tracking
          ? p(`Tracking number: <strong style="color:${C.ink};font-family:monospace">${esc(o.tracking)}</strong>`)
          : p('We’ll share the tracking number on your order page once the courier gives it to us.')) +
        button(link, 'View your order') +
        lines(o),
    ),
  });
}

export function confirmEmail(to: string, name: string, link: string) {
  sendLater({
    to,
    name,
    subject: 'Confirm your email',
    link,
    html: layout(
      'Confirm your email',
      p(`Hi ${esc(name.trim().split(/\s+/)[0])}, thanks for making an account. Confirm that <strong style="color:${C.ink}">${esc(to)}</strong> is your email so your order updates reach you.`) +
        button(link, 'Confirm my email') +
        p('The link works for 7 days. If you didn’t make an account with us, ignore this email.'),
    ),
  });
}

export function passwordReset(to: string, link: string, admin: boolean) {
  sendLater({
    to,
    subject: admin ? 'Reset your admin password' : 'Reset your password',
    link,
    html: layout(
      'Reset your password',
      p(`Someone asked to reset the password for <strong style="color:${C.ink}">${esc(to)}</strong>${admin ? ' on the store admin' : ''}.`) +
        p('Open this link within 1 hour to choose a new one. It works once.') +
        button(link, 'Choose a new password') +
        p('If this wasn’t you, ignore this email. Your password stays the same.'),
    ),
  });
}
