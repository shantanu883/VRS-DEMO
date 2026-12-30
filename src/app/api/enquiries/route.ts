import { NextRequest, NextResponse } from 'next/server';

interface EnquiryPayload {
  project?: string;
  floor?: string;
  flat?: string;
  unit_summary?: string;
  name?: string;
  phone?: string;
  email?: string;
  preferred_date?: string;
  message?: string;
  page_url?: string;
  _gotcha?: string;
}

export async function POST(req: NextRequest) {
  let body: EnquiryPayload;
  try {
    body = (await req.json()) as EnquiryPayload;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  // Spam honeypot check
  if (body._gotcha) {
    return NextResponse.json({ ok: true, mode: 'ignored' });
  }

  const name = (body.name ?? '').trim();
  const phone = (body.phone ?? '').trim();
  const email = (body.email ?? '').trim();

  if (!name || !phone || !email) {
    return NextResponse.json(
      { error: 'Name, phone number, and email are required.' },
      { status: 400 }
    );
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return NextResponse.json(
      { error: 'Please provide a valid email address.' },
      { status: 400 }
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.ENQUIRY_TO_EMAIL;
  const fromEmail = process.env.ENQUIRY_FROM_EMAIL || 'onboarding@resend.dev';

  const summary = {
    project: body.project || 'Skyline Residences (Demo Project)',
    floor: body.floor || 'Not specified',
    flat: body.flat || 'Not specified',
    unit_summary: body.unit_summary || '',
    name,
    phone,
    email,
    preferred_date: body.preferred_date || 'Flexible',
    message: (body.message ?? '').trim() || '—',
    page_url: body.page_url || '',
  };

  if (apiKey && toEmail) {
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: email,
          subject: `VRconstructS Enquiry — ${summary.flat} (${summary.floor})`,
          text: [
            `New enquiry received via VRconstructS`,
            ``,
            `Project: ${summary.project}`,
            `Floor: ${summary.floor}`,
            `Flat: ${summary.flat}`,
            summary.unit_summary ? `Unit Summary: ${summary.unit_summary}` : '',
            ``,
            `Name: ${summary.name}`,
            `Phone / WhatsApp: ${summary.phone}`,
            `Email: ${summary.email}`,
            `Preferred Date: ${summary.preferred_date}`,
            `Message: ${summary.message}`,
            ``,
            summary.page_url ? `Link: ${summary.page_url}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
        }),
      });

      if (!resendRes.ok) {
        const errText = await resendRes.text();
        console.error('Resend API error:', errText);
        return NextResponse.json(
          { error: 'Unable to send email right now. Please try again later.' },
          { status: 502 }
        );
      }

      return NextResponse.json({ ok: true, mode: 'email_sent' });
    } catch (err) {
      console.error('Enquiry send failed:', err);
      return NextResponse.json(
        { error: 'Email service is temporarily unavailable.' },
        { status: 502 }
      );
    }
  }

  // Honest demo fallback when email environment variables are not configured yet
  console.log('[VRconstructS Demo Enquiry]', summary);
  return NextResponse.json({
    ok: true,
    mode: 'demo',
    fallbackEmail: toEmail || null,
  });
}
