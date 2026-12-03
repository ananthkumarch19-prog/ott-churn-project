import { Customer, FEATURE_KEYS } from './dataset';

export interface Model {
  weights: number[];
  bias: number;
  means: number[];
  stds: number[];
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

function normalize(customers: Customer[]): { means: number[]; stds: number[] } {
  const means = FEATURE_KEYS.map(k => {
    const vals = customers.map(c => c[k] as number);
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  });
  const stds = FEATURE_KEYS.map((k, i) => {
    const vals = customers.map(c => c[k] as number);
    const variance = vals.map(v => (v - means[i]) ** 2).reduce((a, b) => a + b, 0) / vals.length;
    return Math.sqrt(variance) || 1;
  });
  return { means, stds };
}

function featureVector(c: Customer, means: number[], stds: number[]): number[] {
  return FEATURE_KEYS.map((k, i) => ((c[k] as number) - means[i]) / stds[i]);
}

export function hasModelFeatures(value: unknown): value is Customer {
  if (!value || typeof value !== 'object') return false;
  const fields = value as Record<string, unknown>;
  return FEATURE_KEYS.every(key => typeof fields[key] === 'number' && Number.isFinite(fields[key]));
}

export function trainModel(customers: Customer[]): Model {
  const { means, stds } = normalize(customers);
  const n = FEATURE_KEYS.length;
  let weights = new Array(n).fill(0.0);
  let bias = 0.0;
  const lr = 0.1;
  const epochs = 800;

  const features = customers.map(c => featureVector(c, means, stds));
  const labels = customers.map(c => c.churnLabel ?? 0);

  for (let epoch = 0; epoch < epochs; epoch++) {
    const dw = new Array(n).fill(0);
    let db = 0;
    features.forEach((x, i) => {
      const z = x.reduce((s, xi, j) => s + xi * weights[j], 0) + bias;
      const err = sigmoid(z) - labels[i];
      x.forEach((xi, j) => { dw[j] += err * xi; });
      db += err;
    });
    weights = weights.map((w, j) => w - (lr * dw[j]) / features.length);
    bias -= (lr * db) / features.length;
  }

  return { weights, bias, means, stds };
}

export function predictChurn(customer: Customer, model: Model): number {
  const x = featureVector(customer, model.means, model.stds);
  const z = x.reduce((s, xi, i) => s + xi * model.weights[i], 0) + model.bias;
  return Math.round(sigmoid(z) * 1000) / 10;
}

export function getRiskFactors(c: Customer): string[] {
  const factors: string[] = [];
  if (c.tenure < 6) factors.push(`Short tenure (${c.tenure}mo)`);
  if (c.supportCalls >= 6) factors.push(`High support calls (${c.supportCalls})`);
  if (c.contractType === 0) factors.push('Month-to-month contract');
  if (c.monthlyCharges > 80) factors.push(`High charges ($${c.monthlyCharges})`);
  if (c.avgWatchHours < 3) factors.push(`Low watch time (${c.avgWatchHours}h/day)`);
  if (c.paymentFailures >= 2) factors.push(`Payment failures (${c.paymentFailures}x)`);
  if (c.lastLoginDays > 30) factors.push(`Inactive ${c.lastLoginDays} days`);
  if (c.numDevices === 1) factors.push('Single device only');
  return factors;
}
