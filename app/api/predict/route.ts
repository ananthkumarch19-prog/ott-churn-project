import { NextRequest, NextResponse } from 'next/server';
import { generateDataset } from '@/lib/dataset';
import { trainModel, predictChurn, getRiskFactors, hasModelFeatures } from '@/lib/model';

let cachedModel: ReturnType<typeof trainModel> | null = null;

function getModel() {
  if (!cachedModel) {
    const data = generateDataset();
    cachedModel = trainModel(data);
  }
  return cachedModel;
}

export async function POST(req: NextRequest) {
  try {
    const customer = await req.json().catch(() => null);
    if (!hasModelFeatures(customer)) {
      return NextResponse.json({ error: 'All 11 numeric model features are required.' }, { status: 400 });
    }
    const model = getModel();
    const churnPct = predictChurn(customer, model);
    const factors = getRiskFactors(customer);
    const action = churnPct >= 80 ? 'BLOCK' : churnPct >= 40 ? 'REVIEW' : 'ALLOW';
    return NextResponse.json({ churnPct, factors, action, timestamp: new Date().toISOString() });
  } catch (e) {
    return NextResponse.json({ error: 'Prediction failed' }, { status: 500 });
  }
}

export async function GET() {
  const model = getModel();
  const data = generateDataset();
  const predictions = data.map(c => ({
    ...c,
    churnPct: predictChurn(c, model),
    factors: getRiskFactors(c),
    action: (() => {
      const p = predictChurn(c, model);
      return p >= 80 ? 'BLOCK' : p >= 40 ? 'REVIEW' : 'ALLOW';
    })(),
    timestamp: new Date().toISOString(),
  })).sort((a, b) => b.churnPct - a.churnPct);
  return NextResponse.json({ predictions, total: predictions.length });
}
