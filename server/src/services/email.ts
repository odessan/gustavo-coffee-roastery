import { courierLabel, orderTotal, weight, type roastSheet } from '@/lib/admin';
import { waUrl } from '@/lib/contact';
import { formatIDR } from '@/lib/format';
import { itemLabel } from '@/lib/options';
import type { AdminNotice, StoreSettings } from '@/types';
import { admins } from '../models/admin.ts';
import type { StoredOrder } from '../models/order.ts';
import { adminUrl, orderLink } from '../utils/links.ts';
import { getSettings } from './settings.ts';

type Mail = { to: string; name?: string; subject: string; html: string; link: string };

const NOT_DELIVERABLE = /@(example\.(com|net|org)|[^@\s]+\.test)$/i;

const C = { page: '#f3f1ec', card: '#fbfaf7', line: '#d9d4ca', ink: '#171512', ink2: '#4b463e', ash: '#6e685e', cherry: '#8c2a1b' };
const SANS = "'Barlow', system-ui, -apple-system, 'Segoe UI', sans-serif";
const HEADING = "'Neue Haas Grotesk Display Pro', 'Helvetica Neue', Helvetica, Arial, sans-serif";

export async function send(mail: Mail, fromName: string) {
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
      sender: { email: from, name: fromName },
      to: [{ email: mail.to, ...(mail.name && { name: mail.name }) }],
      subject: mail.subject,
      htmlContent: mail.html,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Brevo refused the email to ${mail.to}: ${res.status} ${await res.text().catch(() => '')}`);
  console.log(`[email sent] to ${mail.to}: ${mail.subject}`);
}

const sendLater = (build: (s: StoreSettings) => Mail) =>
  void getSettings()
    .then((s) => send(build(s), s.name))
    .catch((e) => console.error(e));

const notifyAdmins = (kind: AdminNotice, build: (s: StoreSettings) => Omit<Mail, 'to'>) =>
  void getSettings()
    .then(async (s) => {
      if (!s.notices[kind]) return;
      const to = s.notifyEmail.trim() ? [s.notifyEmail.trim()] : (await admins.find().toArray()).map((a) => a.email);
      const mail = build(s);
      for (const address of to) await send({ ...mail, to: address }, s.name);
    })
    .catch((e) => console.error(e));

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const p = (html: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${C.ink2}">${html}</p>`;

const button = (href: string, label: string) =>
  `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 24px"><tr><td style="background:${C.ink};border-radius:4px">` +
  `<a href="${esc(href)}" style="display:inline-block;padding:14px 22px;font-family:${SANS};font-size:16px;font-weight:600;color:${C.page};text-decoration:none">${esc(label)}</a>` +
  `</td></tr></table>`;

function layout(s: StoreSettings, heading: string, body: string) {
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(heading)}</title></head>` +
    `<body style="margin:0;padding:0;background:${C.page}">` +
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.page}"><tr><td align="center" style="padding:32px 16px">` +
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:${C.card};border:1px solid ${C.line};border-radius:4px">` +
    `<tr><td style="padding:32px 28px;font-family:${SANS};color:${C.ink}">` +
    `<p style="margin:0 0 24px;font-family:${HEADING};font-size:15px;font-weight:600;letter-spacing:0.02em;color:${C.ink}">${esc(s.name)}</p>` +
    `<h1 style="margin:0 0 16px;font-family:${HEADING};font-size:28px;line-height:1.15;font-weight:600;color:${C.ink}">${esc(heading)}</h1>` +
    body +
    `<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid ${C.line};font-size:14px;line-height:1.6;color:${C.ash}">` +
    `Questions? WhatsApp us at <a href="${esc(waUrl(s.whatsapp))}" style="color:${C.cherry}">${esc(s.whatsapp)}</a> or email <a href="mailto:${esc(s.email)}" style="color:${C.cherry}">${esc(s.email)}</a>.</p>` +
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
  const to = o.email;
  if (!to || o.sample) return;
  const link = orderLink(o.id);
  sendLater((s) => ({
    to,
    name: o.address?.name,
    subject: `Order ${o.id}: waiting for payment`,
    link,
    html: layout(
      s,
      'We’ve got your order',
      p(`Hi ${esc(firstName(o))}, thanks for ordering. Order <strong style="color:${C.ink}">${esc(o.id)}</strong> is waiting for payment.`) +
        p('If the payment window closed before you finished, you can pay from your order page.') +
        button(link, 'View order and pay') +
        lines(o) +
        p('We’ll email you again once the payment comes through.'),
    ),
  }));
}

export function paymentReceived(o: StoredOrder) {
  const to = o.email;
  if (!to || o.sample) return;
  const link = orderLink(o.id);
  sendLater((s) => ({
    to,
    name: o.address?.name,
    subject: `Order ${o.id}: payment received`,
    link,
    html: layout(
      s,
      'Payment received',
      p(`Thanks, ${esc(firstName(o))}. We’ve received your payment for order <strong style="color:${C.ink}">${esc(o.id)}</strong>.`) +
        p('You can check where it is any time from your order page.') +
        button(link, 'View your order') +
        lines(o),
    ),
  }));
}

export function orderShipped(o: StoredOrder) {
  const to = o.email;
  if (!to || o.sample) return;
  const link = orderLink(o.id);
  sendLater((s) => ({
    to,
    name: o.address?.name,
    subject: `Order ${o.id}: shipped`,
    link,
    html: layout(
      s,
      'Your coffee is on its way',
      p(`Hi ${esc(firstName(o))}, order <strong style="color:${C.ink}">${esc(o.id)}</strong> has left the roastery.`) +
        (o.tracking
          ? p(`Tracking number: <strong style="color:${C.ink};font-family:monospace">${esc(o.tracking)}</strong>`)
          : p('We’ll share the tracking number on your order page once the courier gives it to us.')) +
        button(link, 'View your order') +
        lines(o),
    ),
  }));
}

export function confirmEmail(to: string, name: string, link: string) {
  sendLater((s) => ({
    to,
    name,
    subject: 'Confirm your email',
    link,
    html: layout(
      s,
      'Confirm your email',
      p(`Hi ${esc(name.trim().split(/\s+/)[0])}, thanks for making an account. Confirm that <strong style="color:${C.ink}">${esc(to)}</strong> is your email so your order updates reach you.`) +
        button(link, 'Confirm my email') +
        p('The link works for 7 days. If you didn’t make an account with us, ignore this email.'),
    ),
  }));
}

export function passwordReset(to: string, link: string, admin: boolean) {
  sendLater((s) => ({
    to,
    subject: admin ? 'Reset your admin password' : 'Reset your password',
    link,
    html: layout(
      s,
      'Reset your password',
      p(`Someone asked to reset the password for <strong style="color:${C.ink}">${esc(to)}</strong>${admin ? ' on the store admin' : ''}.`) +
        p('Open this link within 1 hour to choose a new one. It works once.') +
        button(link, 'Choose a new password') +
        p('If this wasn’t you, ignore this email. Your password stays the same.'),
    ),
  }));
}

export function paidNotice(o: StoredOrder) {
  if (o.sample) return;
  const link = `${adminUrl()}/orders/${encodeURIComponent(o.id)}`;
  const bags = o.lines.reduce((n, l) => n + l.qty, 0);
  notifyAdmins('paid', (s) => ({
    subject: `Paid: ${o.id}, ${bags} ${bags === 1 ? 'bag' : 'bags'} to pack`,
    link,
    html: layout(
      s,
      `${o.id} is paid`,
      p(`${esc(o.address?.name ?? o.customer.name)} paid for ${bags} ${bags === 1 ? 'bag' : 'bags'}. Pack these:`) + lines(o) + button(link, 'Open the order'),
    ),
  }));
}

export type StockAlert = { name: string; size: string; left: number };

export function stockNotice(kind: 'low' | 'sold', alerts: StockAlert[]) {
  if (!alerts.length) return;
  const link = `${adminUrl()}/inventory`;
  const title = kind === 'sold' ? 'Sold out' : 'Low stock';
  const what = (a: StockAlert) => (kind === 'sold' ? `${a.name}, ${a.size}` : a.name);
  notifyAdmins(kind, (s) => ({
    subject: `${title}: ${alerts.length === 1 ? what(alerts[0]) : `${alerts.length} coffees`}`,
    link,
    html: layout(
      s,
      title,
      p(kind === 'sold' ? 'These sizes now show “Sold out” on the shop:' : 'These coffees are at or below their low-stock alert:') +
        `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px">` +
        alerts
          .map(
            (a) =>
              `<tr><td style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:15px;color:${C.ink}">${esc(what(a))}</td>` +
              `<td align="right" style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:15px;color:${C.ink};white-space:nowrap">${a.left} ${a.left === 1 ? 'bag' : 'bags'} left</td></tr>`,
          )
          .join('') +
        `</table>` +
        button(link, 'Open Inventory'),
    ),
  }));
}

export function roastSheetNotice(sheet: ReturnType<typeof roastSheet>, day: string) {
  if (!sheet.bags) return;
  const link = `${adminUrl()}/roast-sheet`;
  notifyAdmins('sheet', (s) => ({
    subject: `Roast sheet for ${day}: ${sheet.bags} ${sheet.bags === 1 ? 'bag' : 'bags'}`,
    link,
    html: layout(
      s,
      `Roast sheet for ${day}`,
      p(`${sheet.bags} ${sheet.bags === 1 ? 'bag' : 'bags'} (${weight(sheet.grams)}) from ${sheet.orders} paid ${sheet.orders === 1 ? 'order' : 'orders'}:`) +
        `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px">` +
        sheet.rows
          .map(
            (r) =>
              `<tr><td style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:15px;line-height:1.5;color:${C.ink}">` +
              `${esc(r.name)}<br><span style="color:${C.ash}">${esc(itemLabel(r.size, r.grind))}</span></td>` +
              `<td align="right" style="padding:10px 0;border-bottom:1px solid ${C.line};font-size:15px;color:${C.ink};white-space:nowrap">${r.n} ${r.n === 1 ? 'bag' : 'bags'}</td></tr>`,
          )
          .join('') +
        `</table>` +
        button(link, 'Open the roast sheet'),
    ),
  }));
}
