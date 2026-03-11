import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { customer, churnPct } = await req.json();
    const contractLabels = ['month-to-month', 'annual', 'bi-annual'];

    const prompt = `You are a concise customer retention strategist for an OTT streaming platform. A subscriber has a ${churnPct}% churn probability.

Customer profile:
- Name: ${customer.name}
- Platform: ${customer.platform} (${customer.plan} plan)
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await response.json();
    const text = data.content?.[0]?.text || 'Offer a personalised discount and a dedicated win-back campaign.';
    return NextResponse.json({ recommendation: text });
  } catch (e) {
    return NextResponse.json({ recommendation: 'Offer a personalised discount and a dedicated win-back campaign.' });
  }
}
