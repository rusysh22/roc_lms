import "server-only";
import { after } from "next/server";
import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";
import type { Locale } from "@/content/types";
import type { Order } from "@/generated/prisma/client";
import { fill, messages } from "@/i18n/messages";
import { billingOf, periodOf } from "@/lib/billing";
import { formatDay } from "@/lib/day";
import { invoiceFile, invoiceNo, isMethod, sellerOf } from "@/lib/invoice";
import { rupiah } from "@/lib/pricing";
import { getCatalog } from "./catalog";
import { db } from "./db";
import { mailReady, sendMail } from "./mail";

const localeOf = (o: Pick<Order, "locale">): Locale => (o.locale === "en" ? "en" : "id");
/** Every word on an invoice, shared by the page, the PDF, and the email. */
export async function invoiceOf(order: Order, l: Locale = localeOf(order)) {
  const { site } = await getCatalog();
  const [t, billing] = [messages[l], billingOf(site)];
  const i = t.invoice;
  return {
    t: i, no: invoiceNo(order), seller: sellerOf(site), buyer: { name: order.buyerName, email: order.buyerEmail },
    status: order.status, date: formatDay(order.createdAt, l), decided: order.decidedAt && formatDay(order.decidedAt, l),
    item: fill(i.item, { period: i.periods[periodOf(order.period)] }), total: rupiah(order.amount), method: isMethod(order.method) ? i.methods[order.method] : "", reason: order.reason,
    // Only a waiting order still needs these.
    steps: order.status === "PENDING" ? site.instructions : "", pay: order.status === "PENDING" && billing.provider === "link" ? billing.link : "",
  };
}

const [ink, soft, line, green, pale] = [rgb(0.06, 0.12, 0.09), rgb(0.38, 0.44, 0.41), rgb(0.82, 0.86, 0.84), rgb(0.063, 0.486, 0.255), rgb(0.93, 0.965, 0.945)];
const stamp = { PENDING: rgb(0.62, 0.38, 0), PAID: green, REJECTED: rgb(0.72, 0.11, 0.11) };
export async function invoicePdf(order: Order, l?: Locale) {
  const v = await invoiceOf(order, l);
  const doc = await PDFDocument.create();
  doc.setTitle(v.no);
  doc.setAuthor(v.seller.name);
  let page = doc.addPage([595, 842]);
  const [normal, bold] = [await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold)];
  // The built-in fonts only know Latin letters. Anything else would stop the whole document.
  const known = new Set(normal.getCharacterSet());
  const safe = (s: string) => [...s.normalize("NFC")].map((ch) => (known.has(ch.codePointAt(0)!) ? ch : "?")).join("");
  const wrap = (s: string, font: PDFFont, size: number, width: number) => s.split("\n").flatMap((raw) => {
    const out: string[] = [];
    let now = "";
    for (let word of safe(raw).split(" ")) {
      if (font.widthOfTextAtSize(`${now} ${word}`.trim(), size) <= width) { now = `${now} ${word}`.trim(); continue; }
      if (now) out.push(now);
      while (font.widthOfTextAtSize(word, size) > width) { let n = word.length; while (n > 1 && font.widthOfTextAtSize(word.slice(0, n), size) > width) n--; out.push(word.slice(0, n)); word = word.slice(n); }
      now = word;
    }
    return [...out, now];
  });
  const put = (s: string, x: number, y: number, { font = normal, size = 10.5, color = ink, width = 495, flow = false } = {}) => {
    let at = y;
    for (const row of wrap(s, font, size, width)) { if (flow && at < 80) { page = doc.addPage([595, 842]); at = 780; } page.drawText(row, { x, y: at, font, size, color }); at -= size * 1.45; }
    return at;
  };
  const right = (s: string, x: number, y: number, font = normal, size = 10.5, color = ink) => page.drawText(safe(s), { x: x - font.widthOfTextAtSize(safe(s), size), y, font, size, color });

  page.drawRectangle({ x: 0, y: 742, width: 595, height: 100, color: green });
  for (const [path, opacity] of [["M380 102H790A283 283 0 0 1 790 668H158L100 573 150 485H765A95 95 0 0 0 765 295H270Z", 1], ["M388 668 270 850 380 1030H775C900 1030 1000 950 1073 825L938 742C895 805 840 850 745 850H503Z", 0.78]] as const) page.drawSvgPath(path, { x: 45, y: 816, scale: 0.044, color: rgb(1, 1, 1), opacity });
  put(v.seller.name, 104, 787, { font: bold, size: 15, color: rgb(1, 1, 1), width: 270 });
  right(v.t.title, 545, 794, bold, 22, rgb(1, 1, 1));
  right(v.no, 545, 772, normal, 11, rgb(1, 1, 1));

  const label = (s: string, x: number, y: number) => put(s, x, y, { size: 9, color: soft });
  label(v.t.from, 50, 706);
  let a = put(v.seller.name, 50, 690, { font: bold, width: 225 });
  for (const s of [v.seller.address, v.seller.email, v.seller.tax && `${v.t.tax} ${v.seller.tax}`]) if (s) a = put(s, 50, a, { width: 225, size: 10 });
  label(v.t.to, 310, 706);
  let b = put(v.buyer.name, 310, 690, { font: bold, width: 235 });
  b = put(v.buyer.email, 310, b, { width: 235, size: 10 });
  let y = Math.min(a, b) - 14;
  label(v.t.date, 50, y); label(v.t.code, 200, y); label(v.t.status, 380, y);
  put(v.date, 50, y - 15, { font: bold }); put(order.id, 200, y - 15, { font: bold }); put(v.t.statuses[v.status], 380, y - 15, { font: bold, color: stamp[v.status], width: 165 });
  y -= 48;
  page.drawRectangle({ x: 50, y: y - 8, width: 495, height: 26, color: pale });
  put(v.t.about, 62, y, { font: bold, size: 9.5 }); right(v.t.amount, 533, y, bold, 9.5);
  y -= 32;
  right(v.total, 533, y);
  y = put(v.item, 62, y, { width: 340 }) - 4;
  page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 0.8, color: line });
  y -= 26;
  put(v.t.total, 62, y, { font: bold, size: 13 }); right(v.total, 533, y, bold, 15);
  y -= 40;
  if (v.decided) y = put(`${fill(v.status === "PAID" ? v.t.paidOn : v.t.refusedOn, { date: v.decided })}${v.method ? `, ${v.method}` : ""}`, 50, y, { font: bold, color: stamp[v.status] }) - 6;
  if (v.status === "REJECTED" && v.reason) y = put(v.reason, 50, y) - 6;
  if (v.steps || v.pay) {
    y = put(v.t.how, 50, y, { font: bold, size: 12 }) - 4;
    for (const s of [v.steps, v.pay]) if (s) y = put(s, 50, y, { flow: true }) - 4;
  }
  put(v.t.thanks, 50, 50, { size: 9, color: soft });
  return Buffer.from(await doc.save());
}

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
export async function invoiceMail(order: Order) {
  const l = localeOf(order);
  const v = await invoiceOf(order, l);
  const m = v.t.mails[order.status];
  const url = `${process.env.BETTER_AUTH_URL ?? ""}/${l}/orders/${order.id}`;
  const rows: [string, string][] = [[v.t.number, v.no], [v.t.about, v.item], [v.t.total, v.total], [v.t.status, v.t.statuses[v.status]], ...(v.method ? [[v.t.method, v.method] as [string, string]] : [])];
  const extra = [v.reason && order.status === "REJECTED" ? v.reason : "", v.steps, v.pay].filter(Boolean);
  const text = [fill(v.t.hello, { name: v.buyer.name }), m.body, rows.map(([k, x]) => `${k}: ${x}`).join("\n"), ...extra, `${m.button}: ${url}`, v.seller.name].join("\n\n");
  const html = `<!doctype html><html lang="${l}"><body style="margin:0;background:#eef4f0;padding:24px 12px;font-family:'Segoe UI',Verdana,sans-serif;color:#10201a"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:10px;overflow:hidden"><tr><td style="background:#107c41;color:#ffffff;padding:22px 28px;font-size:18px;font-weight:700">${esc(v.seller.name)}</td></tr><tr><td style="padding:28px"><h1 style="margin:0 0 12px;font-size:22px">${esc(m.subject.split(" {")[0])}</h1><p style="margin:0 0 8px;font-size:16px;line-height:1.6">${esc(fill(v.t.hello, { name: v.buyer.name }))}</p><p style="margin:0 0 20px;font-size:16px;line-height:1.6">${esc(m.body)}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #d3ddd7">${rows.map(([k, x]) => `<tr><td style="padding:11px 0;border-bottom:1px solid #d3ddd7;color:#5a6962">${esc(k)}</td><td align="right" style="padding:11px 0;border-bottom:1px solid #d3ddd7;font-weight:700">${esc(x)}</td></tr>`).join("")}</table>${extra.map((s) => `<p style="margin:20px 0 0;padding:14px 16px;background:#eef6f1;border-radius:8px;font-size:15px;line-height:1.6;white-space:pre-line">${esc(s)}</p>`).join("")}<p style="margin:26px 0 0"><a href="${esc(url)}" style="display:inline-block;background:#107c41;color:#ffffff;padding:13px 22px;border-radius:7px;font-weight:700;text-decoration:none">${esc(m.button)}</a></p></td></tr></table></td></tr></table></body></html>`;
  return { to: order.buyerEmail, subject: fill(m.subject, { no: v.no }), text, html, attachments: [{ filename: invoiceFile(order), content: await invoicePdf(order) }] };
}

/** Sends the invoice as it stands now and writes the outcome into the history. Never throws, because a payment must not fail with an email. */
export async function sendInvoice(id: string, by = "") {
  const order = await db().order.findUnique({ where: { id } });
  if (!order?.buyerEmail) return false;
  let sent = false;
  try {
    sent = await sendMail(await invoiceMail(order));
  } catch (e) {
    console.error(`Invoice ${id} was not sent:`, e instanceof Error ? e.message : e);
  }
  await db().orderEvent.create({ data: { orderId: id, kind: sent ? "mailed" : "unmailed", detail: sent ? order.buyerEmail : mailReady() ? "failed" : "setup", by } }).catch(() => null);
  return sent;
}
/** After the answer has gone out, so nobody waits for a mail server. */
export function mailInvoice(id: string) {
  try { after(() => sendInvoice(id)); } catch { void sendInvoice(id); }
}
