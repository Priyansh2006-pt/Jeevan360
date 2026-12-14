import type { CycleState, PersonaKey } from "./types";
import { getDefaultDueDateIso } from "../format";

export interface PersonaProfile {
  key: Exclude<PersonaKey, "custom">;
  name: string;
  nameHi: string;
  role: string;
  roleHi: string;
  city: string;
  avatarInitials: string;
  policyLabel: string;
  challenge: string;
  challengeHi: string;
  insight: string;
  insightHi: string;
  premium: number;
  opening: number;
  cap: number;
  buffer: number;
  rows: [number, number][];
}

export const PERSONA_PROFILES: Record<
  Exclude<PersonaKey, "custom">,
  PersonaProfile
> = {
  rahul: {
    key: "rahul",
    name: "Rahul Kumar",
    nameHi: "राहुल कुमार",
    role: "Delivery partner",
    roleHi: "डिलीवरी पार्टनर",
    city: "Pune",
    avatarInitials: "RK",
    policyLabel: "Illustrative Term Protection (₹600/mo)",
    challenge:
      "Rainy weeks and platform slowdowns cut weekly payouts in half while rent and groceries stay fixed.",
    challengeHi:
      "बारिश और कम ऑर्डर वाले हफ्तों में कमाई आधी रह जाती है, जबकि घर का खर्च उतना ही रहता है।",
    insight:
      "Week 3 peak earnings comfortably carry the cycle without touching Week 2 essentials.",
    insightHi:
      "तीसरे हफ्ते की अच्छी कमाई दूसरे हफ्ते के जरूरी खर्चों को छुए बिना प्रीमियम पूरा कर सकती है।",
    premium: 600,
    opening: 0,
    cap: 30,
    buffer: 0,
    rows: [
      [5000, 3800],
      [2500, 2400],
      [6000, 4000],
      [3500, 3200],
    ],
  },
  asha: {
    key: "asha",
    name: "Asha Devi",
    nameHi: "आशा देवी",
    role: "Home-based entrepreneur",
    roleHi: "गृह-उद्यमी (टिफिन एवं सिलाई)",
    city: "Jaipur",
    avatarInitials: "AD",
    policyLabel: "Illustrative Family Protection (₹900/mo)",
    challenge:
      "Tiffin and tailoring orders surge during festivals but dip sharply during school holidays.",
    challengeHi:
      "त्योहारों में ऑर्डर बढ़ते हैं लेकिन छुट्टियों के हफ्तों में आय अचानक कम हो जाती है।",
    insight:
      "Keeping a ₹200 weekly household buffer protects family essentials during slow order weeks.",
    insightHi:
      "₹200 का साप्ताहिक बफर धीमे हफ्तों में परिवार के जरूरी खर्चों को सुरक्षित रखता है।",
    premium: 900,
    opening: 100,
    cap: 30,
    buffer: 200,
    rows: [
      [4800, 3100],
      [3200, 3000],
      [6400, 3400],
      [4400, 3200],
    ],
  },
  imran: {
    key: "imran",
    name: "Imran Sheikh",
    nameHi: "इमरान शेख",
    role: "App-based cab driver",
    roleHi: "कैब ड्राइवर",
    city: "Mumbai",
    avatarInitials: "IS",
    policyLabel: "Illustrative Term Cover (₹1,200/mo)",
    challenge:
      "Fuel prices, vehicle servicing, and monsoon traffic create unpredictable net weekly take-home.",
    challengeHi:
      "ईंधन, गाड़ी की मरम्मत और बारिश के कारण साप्ताहिक बचत अस्थिर रहती है।",
    insight:
      "Adaptive spread absorbs Week 2 servicing dip using Week 1 and Week 3 airport-surge surplus.",
    insightHi:
      "अडैप्टिव प्लान पहले और तीसरे हफ्ते की अच्छी कमाई से दूसरे हफ्ते की गिरावट को संतुलित करता है।",
    premium: 1200,
    opening: 150,
    cap: 25,
    buffer: 300,
    rows: [
      [7800, 5200],
      [4800, 4600],
      [8600, 5400],
      [6400, 5000],
    ],
  },
  neha: {
    key: "neha",
    name: "Neha Verma",
    nameHi: "नेहा वर्मा",
    role: "Independent freelancer",
    roleHi: "फ्रीलांस डिज़ाइनर",
    city: "Bengaluru",
    avatarInitials: "NV",
    policyLabel: "Illustrative Life Shield (₹1,800/mo)",
    challenge:
      "Client invoices arrive in lumpy milestones—two high-cash weeks followed by zero-payout weeks.",
    challengeHi:
      "क्लाइंट भुगतान एक साथ बड़े हिस्सों में आता है—कुछ हफ्तों में ₹0 आय होती है।",
    insight:
      "APE automatically sets ₹0 during invoice-gap weeks and funds the premium from milestone weeks.",
    insightHi:
      "इनवॉइस गैप वाले हफ्तों में APE अपने आप ₹0 सुझाता है और भुगतान वाले हफ्तों से लक्ष्य पूरा करता है।",
    premium: 1800,
    opening: 0,
    cap: 25,
    buffer: 500,
    rows: [
      [12500, 6200],
      [3500, 5800],
      [11800, 6200],
      [4200, 5800],
    ],
  },
  rajesh: {
    key: "rajesh",
    name: "Rajesh Gupta",
    nameHi: "राजेश गुप्ता",
    role: "Small business owner",
    roleHi: "किराना दुकान मालिक",
    city: "Indore",
    avatarInitials: "RG",
    policyLabel: "Illustrative Family Term Plan (₹1,500/mo)",
    challenge:
      "Wholesale inventory restocking drains cash flow in alternate weeks despite healthy monthly sales.",
    challengeHi:
      "थोक माल भरने वाले हफ्तों में नकदी कम हो जाती है, भले ही मासिक बिक्री अच्छी हो।",
    insight:
      "Inventory-heavy Week 2 drops safely to near-zero while strong retail weeks keep coverage ready.",
    insightHi:
      "स्टॉक भरने वाले दूसरे हफ्ते में बचत कम रहती है और बिक्री वाले हफ्तों में प्रीमियम तैयार हो जाता है।",
    premium: 1500,
    opening: 200,
    cap: 28,
    buffer: 400,
    rows: [
      [9400, 6400],
      [6100, 5900],
      [10800, 6800],
      [7800, 6200],
    ],
  },
};

export const PERSONA_LIST: PersonaProfile[] = [
  PERSONA_PROFILES.rahul,
  PERSONA_PROFILES.asha,
  PERSONA_PROFILES.imran,
  PERSONA_PROFILES.neha,
  PERSONA_PROFILES.rajesh,
];

export function createCycleFromPersona(
  personaKey: Exclude<PersonaKey, "custom"> = "rahul"
): CycleState {
  const p = PERSONA_PROFILES[personaKey];
  return {
    title: p.policyLabel,
    personaKey: p.key,
    scenario: "variable",
    premium: p.premium,
    opening: p.opening,
    cap: p.cap,
    buffer: p.buffer,
    dueDate: getDefaultDueDateIso(4),
    rows: p.rows.map(([income, cost]) => [income, cost]),
    records: [],
  };
}
