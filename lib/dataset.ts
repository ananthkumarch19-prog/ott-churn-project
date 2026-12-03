export type Platform = 'Netflix' | 'Spotify' | 'Prime Video' | 'Disney+' | 'Apple TV+' | 'Hulu' | 'HBO Max' | 'Peacock';

export interface Customer {
  id: string;
  name: string;
  platform: Platform;
  plan: string;
  tenure: number;
  monthlyCharges: number;
  supportCalls: number;
  contractType: number; // 0=monthly, 1=annual, 2=biannual
  numDevices: number;
  avgWatchHours: number;
  contentDownloads: number;
  profilesUsed: number;
  paymentFailures: number;
  lastLoginDays: number;
  ageGroup: number; // 0=18-24, 1=25-34, 2=35-44, 3=45+
  churnLabel?: number;
}

export type PredictedCustomer = Customer & {
  churnPct: number;
  factors: string[];
  timestamp: string;
};

const NAMES = [
  'Aria Thompson','Rahul Mehta','Sophie Laurent','James Okafor','Mei Lin Zhang',
  'Carlos Rivera','Fatima Al-Hassan','David Kowalski','Nina Petrov','Liam O\'Brien',
  'Yuki Tanaka','Amara Diallo','Ethan Brooks','Priya Sharma','Lucas Müller',
  'Chloe Martin','Omar Abdullah','Isabella Chen','Noah Williams','Elena Rossi',
  'Kwame Asante','Sofia Andersen','Aiden Murphy','Zara Ahmed','Sebastian Cruz',
  'Hana Nakamura','Marcus Johnson','Leila Hosseini','Finn McCarthy','Anika Patel',
  'Tobias Becker','Chiara Romano','Soren Hansen','Yara Khalil','Felix Wagner',
  'Nadia Osei','Connor Walsh','Sakura Ito','Mateo Gonzalez','Astrid Lindqvist',
  'Hassan Al-Rashid','Vivian Zhao','Patrick Byrne','Kamila Kowalczyk','Rio Yamamoto',
  'Ingrid Bjornstad','Jerome Baptiste','Layla Mustafa','Declan Fitzpatrick','Mei Santos',
];

const PLATFORMS: Platform[] = ['Netflix','Spotify','Prime Video','Disney+','Apple TV+','Hulu','HBO Max','Peacock'];

const PLANS: Record<Platform, string[]> = {
  'Netflix': ['Standard','Standard w/ Ads','Premium 4K'],
  'Spotify': ['Individual','Duo','Family'],
  'Prime Video': ['Monthly Add-on','Annual Prime'],
  'Disney+': ['Basic','Premium'],
  'Apple TV+': ['Monthly','Annual'],
  'Hulu': ['With Ads','No Ads','Live TV'],
  'HBO Max': ['With Ads','Ad-Free','Ultimate'],
  'Peacock': ['Free','Premium','Premium Plus'],
};

// Hash both keys so different customers and features have reproducible variation.
function seeded(id: string, feature: number) {
  let hash = 2166136261;
  for (const char of id + ':' + feature) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

export function generateDataset(): Customer[] {
  return NAMES.map((name, i) => {
    const id = `C${String(i + 1).padStart(3, '0')}`;
    const platform = PLATFORMS[i % PLATFORMS.length];
    const plans = PLANS[platform];
    const plan = plans[i % plans.length];
    const s = (o: number) => seeded(id, o);

    const tenure = Math.floor(s(1) * 68) + 1;
    const monthlyCharges = +(s(2) * 110 + 8).toFixed(2);
    const supportCalls = Math.floor(s(3) * 14);
    const contractType = Math.floor(s(4) * 3);
    const numDevices = Math.floor(s(5) * 5) + 1;
    const avgWatchHours = +(s(6) * 10 + 0.5).toFixed(1);
    const contentDownloads = Math.floor(s(7) * 50);
    const profilesUsed = Math.floor(s(8) * 5) + 1;
    const paymentFailures = Math.floor(s(9) * 5);
    const lastLoginDays = Math.floor(s(10) * 90);
    const ageGroup = Math.floor(s(11) * 4);

    const churnLabel =
      (tenure < 6 && supportCalls >= 5 && contractType === 0) ? 1
      : (tenure < 4 && monthlyCharges > 70) ? 1
      : (supportCalls >= 10) ? 1
      : (paymentFailures >= 3) ? 1
      : (lastLoginDays > 45 && avgWatchHours < 3) ? 1
      : (tenure > 36 && contractType === 2) ? 0
      : (avgWatchHours < 2 && supportCalls > 3) ? 1 : 0;

    return {
      id, name, platform, plan, tenure, monthlyCharges, supportCalls,
      contractType, numDevices, avgWatchHours, contentDownloads,
      profilesUsed, paymentFailures, lastLoginDays, ageGroup, churnLabel
    };
  });
}

export const FEATURE_KEYS: (keyof Customer)[] = [
  'tenure','monthlyCharges','supportCalls','contractType',
  'numDevices','avgWatchHours','contentDownloads','profilesUsed',
  'paymentFailures','lastLoginDays','ageGroup'
];

export const CONTRACT_LABELS = ['Monthly','Annual','Bi-Annual'];
export const AGE_LABELS = ['18-24','25-34','35-44','45+'];
export const PLATFORM_COLORS: Record<Platform, string> = {
  'Netflix': '#E50914',
  'Spotify': '#1DB954',
  'Prime Video': '#00A8E1',
  'Disney+': '#113CCF',
  'Apple TV+': '#555555',
  'Hulu': '#1CE783',
  'HBO Max': '#5822B4',
  'Peacock': '#0074E4',
};
