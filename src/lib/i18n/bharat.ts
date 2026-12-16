export type BharatLang = "en" | "hi";

export interface BharatCopy {
  tagline: string;
  navOverview: string;
  navOverviewSub: string;
  navPlanner: string;
  navPlannerSub: string;
  navRecovery: string;
  navRecoverySub: string;
  navActivity: string;
  navActivitySub: string;
  navInsurer: string;
  navInsurerSub: string;
  navImpact: string;
  navImpactSub: string;
  greetingPrefix: string;
  heroSub: string;
  upcomingPremium: string;
  recordedReserve: string;
  projectedReserve: string;
  projectedShortfall: string;
  recommendedThisWeek: string;
  quickRecord: string;
  pauseWeek: string;
  onTrack: string;
  targetReached: string;
  shortfallAlert: string;
  essentialsFirstTitle: string;
  essentialsFirstBody: string;
  disclaimerLead: string;
  disclaimerBody: string;
  judgeModeBtn: string;
  nudgesTitle: string;
}

export const BHARAT_COPY: Record<BharatLang, BharatCopy> = {
  en: {
    tagline: "Income changes. Protection shouldn't.",
    navOverview: "Overview",
    navOverviewSub: "Readiness & APE 2.0",
    navPlanner: "Income & Plan",
    navPlannerSub: "Tracker & benchmarks",
    navRecovery: "Recovery Lab",
    navRecoverySub: "Shocks & recovery",
    navActivity: "Activity",
    navActivitySub: "Ledger, undo & CSV",
    navInsurer: "Insurer Intel",
    navInsurerSub: "Synthetic portfolio",
    navImpact: "Impact Lab",
    navImpactSub: "10k synthetic engine",
    greetingPrefix: "Good to see you,",
    heroSub:
      "Save proportionally when earnings are strong. Pause safely at ₹0 when weeks are tight. Essentials always come first.",
    upcomingPremium: "Upcoming premium",
    recordedReserve: "Recorded reserve",
    projectedReserve: "Projected at due date",
    projectedShortfall: "Projected shortfall",
    recommendedThisWeek: "Recommended this week",
    quickRecord: "Quick record",
    pauseWeek: "Pause (₹0)",
    onTrack: "On track",
    targetReached: "Target reached",
    shortfallAlert: "Early shortfall alert",
    essentialsFirstTitle: "Protection comes after essentials.",
    essentialsFirstBody:
      "We change how you prepare for a premium—never the premium amount, due date, or insurance contract.",
    disclaimerLead: "Independent student prototype for SBI Life IdeationX 3.0.",
    disclaimerBody:
      "Simulated financial & insurance data only. No real transactions, automatic deductions, micro-loans, or guaranteed coverage.",
    judgeModeBtn: "2-Min Judge Demo",
    nudgesTitle: "Smart Nudge Centre",
  },
  hi: {
    tagline: "आय बदलती है। सुरक्षा नहीं बदलनी चाहिए।",
    navOverview: "सारांश",
    navOverviewSub: "प्रीमियम तैयारी एवं APE",
    navPlanner: "आय और योजना",
    navPlannerSub: "ट्रैकर एवं तुलना",
    navRecovery: "रिकवरी लैब",
    navRecoverySub: "आपातकालीन सिमुलेशन",
    navActivity: "गतिविधि",
    navActivitySub: "इतिहास, अनडू और CSV",
    navInsurer: "बीमा डैशबोर्ड",
    navInsurerSub: "सिंथेटिक पोर्टफोलियो",
    navImpact: "प्रभाव लैब",
    navImpactSub: "10k सिंथेटिक इंजन",
    greetingPrefix: "नमस्ते,",
    heroSub:
      "अच्छी कमाई वाले हफ्तों में थोड़ा अधिक बचाएं। कठिन हफ्तों में बिना दबाव ₹0 पर रोकें। घर के जरूरी खर्च हमेशा पहले।",
    upcomingPremium: "आगामी प्रीमियम",
    recordedReserve: "दर्ज बचत (रिज़र्व)",
    projectedReserve: "नियत तारीख तक अनुमान",
    projectedShortfall: "संभावित कमी",
    recommendedThisWeek: "इस सप्ताह का सुझाव",
    quickRecord: "तुरंत दर्ज करें",
    pauseWeek: "रोकें (₹0)",
    onTrack: "योजना पर सही",
    targetReached: "लक्ष्य पूरा हुआ",
    shortfallAlert: "कमी की पूर्व चेतावनी",
    essentialsFirstTitle: "जरूरी खर्चों के बाद ही बचत।",
    essentialsFirstBody:
      "हम प्रीमियम की तैयारी का तरीका बदल रहे हैं—प्रीमियम राशि, नियत तारीख या बीमा अनुबंध कभी नहीं बदलता।",
    disclaimerLead: "SBI Life IdeationX 3.0 हेतु स्वतंत्र छात्र प्रोटोटाइप।",
    disclaimerBody:
      "केवल सिम्युलेटेड डेटा। कोई वास्तविक लेनदेन, ऑटो-डेबिट, लोन या बीमा कवरेज की गारंटी नहीं।",
    judgeModeBtn: "2-मिनट जज डेमो",
    nudgesTitle: "स्मार्ट नज सेंटर",
  },
};
