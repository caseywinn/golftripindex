import { NextRequest, NextResponse } from "next/server";
import { getWriteBase, describeAirtableError } from "@/lib/airtableWrite";
import { sendEmails, emailShell, isSandboxSender } from "@/lib/email";
import { SITE_URL } from "@/lib/seo";

const SUBSCRIBERS_TABLE = process.env.AIRTABLE_SUBSCRIBERS_TABLE || "Subscribers";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    const base = getWriteBase();
    await base(SUBSCRIBERS_TABLE).create([
      { fields: { Email: email.toLowerCase().trim(), "Signed Up At": new Date().toISOString().slice(0, 10) } },
    ]);

    // Welcome email: deliver the lead magnet (2027 rankings + booking
    // windows) immediately. Best-effort — a mail failure must not fail the
    // signup, and the sandbox sender only reaches the Resend account owner.
    try {
      if (!isSandboxSender()) {
        const html = emailShell({
          title: "Your 2027 golf trip rankings",
          eyebrow: "Welcome to GTI",
          bodyHtml: `<p style="font-size:15px;line-height:1.7;color:#374151">You're on the list. Start with the two things that matter most for 2027:</p>
          <p style="font-size:15px;line-height:1.7"><a href="${SITE_URL}/trips" style="color:#0b0f1a;font-weight:700">The 2027 Golf Trip Rankings</a> — every destination scored on golf, lodging, food and vibe, with costs and best months.</p>
          <p style="font-size:15px;line-height:1.7"><a href="${SITE_URL}/articles/golf-trip-booking-windows-2027" style="color:#0b0f1a;font-weight:700">6 Months Out Is Late</a> — booking windows for Bandon (2028 drawing closes Jan 3, 2027), Sand Valley, Pebble, Pinehurst and more.</p>
          <p style="font-size:15px;line-height:1.7;color:#374151">Planning something specific? <a href="${SITE_URL}/articles/bachelor-party-golf-trips">Bachelor party trips</a>, <a href="${SITE_URL}/articles/spouse-friendly-trip">couples resorts</a>, <a href="${SITE_URL}/articles/golf-trips-under-1000">trips under $1,000</a>.</p>`,
          footerNote: "Golf Trip Index — independent golf trip rankings.",
        });
        await sendEmails([email.toLowerCase().trim()], {
          subject: "Your 2027 golf trip rankings (+ the Jan 3 Bandon deadline)",
          html,
          text: `You're on the list. Start here:\n\n2027 Golf Trip Rankings: ${SITE_URL}/trips\nBooking windows (Bandon 2028 drawing closes Jan 3, 2027): ${SITE_URL}/articles/golf-trip-booking-windows-2027\n\nGolf Trip Index`,
        });
      }
    } catch (err) {
      console.error("[subscribe] welcome email failed:", err);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    // This was a bare `catch {}`. Signups failed silently in production for as
    // long as they did because nothing recorded why — the route returned
    // "Server error" and threw away the only copy of the cause.
    console.error(
      `[subscribe] write to table "${SUBSCRIBERS_TABLE}" failed: ${describeAirtableError(err)}`
    );
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
