import { NextRequest, NextResponse } from 'next/server';
import { hasModelFeatures } from '@/lib/model';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const customer = body?.customer;
  const churnPct = body?.churnPct;
  if (!hasModelFeatures(customer) || !Number.isFinite(churnPct) || churnPct < 0 || churnPct > 100) {
    return NextResponse.json({ error: 'Provide numeric subscriber features and a churn score from 0 to 100.' }, { status: 400 });
  }

  let suggestion = 'Ask which parts of the subscription the customer uses and offer a plan that matches their needs.';
  if (customer.paymentFailures >= 2) suggestion = 'Send a billing reminder with a secure link to update the payment method before renewal.';
  else if (customer.supportCalls >= 6) suggestion = 'Assign a support specialist to follow up on unresolved tickets within one business day.';
  else if (customer.lastLoginDays > 30) suggestion = 'Send a short selection of new releases and invite the customer to resume watching.';
  const fallback = { source: 'rules', recommendation: suggestion };
  const key = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL;
  if (!key || !model) return NextResponse.json(fallback);

  try {
    const contractLabels = ['month-to-month', 'annual', 'bi-annual'];
    const prompt = `You are a concise customer retention strategist for an OTT streaming platform. A subscriber has a ${churnPct}% churn probability.

Customer profile:
- Tenure: ${customer.tenure} months
- Monthly charge: $${customer.monthlyCharges}
- Avg watch hours/day: ${customer.avgWatchHours}h
- Support calls: ${customer.supportCalls}
- Contract: ${contractLabels[customer.contractType] || 'monthly'}
- Days since last login: ${customer.lastLoginDays}
- Payment failures: ${customer.paymentFailures}
- Devices: ${customer.numDevices}

Provide a SPECIFIC, actionable 2-3 sentence retention recommendation. Be concrete — mention actual tactics (discount %, specific content, outreach timing). Focus on the biggest churn signals.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({ model, max_tokens: 250, messages: [{ role: 'user', content: prompt }] }),
    });
    if (response.ok) {
      const data = await response.json();
      const recommendation = data.content?.[0]?.text;
      if (typeof recommendation === 'string' && recommendation.trim()) {
        return NextResponse.json({ source: 'claude', recommendation });
      }
    }
  } catch {
    // Retention suggestions remain available during provider outages.
  }
  return NextResponse.json(fallback);
}
