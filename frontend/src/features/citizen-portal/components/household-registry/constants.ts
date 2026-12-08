export const WARD_METADATA = [
  { id: '1', name: 'वडा नं. १ (बाँसखर्क)' },
  { id: '2', name: 'वडा नं. २ (बरुवा)' },
  { id: '3', name: 'वडा नं. ३ (भोताङ)' },
  { id: '4', name: 'वडा नं. ४ (थाङपालकोट)' },
  { id: '5', name: 'वडा नं. ५ (गुन्सा)' },
  { id: '6', name: 'वडा नं. ६ (थाङपालधाप)' },
  { id: '7', name: 'वडा नं. ७ (तिपेनी)' },
  { id: '8', name: 'वडा नं. ८ (लागर्चे)' },
];

export const LOCAL_CROPS_PRESETS = [
  'हिमाली रातो आलु',
  'किवी फल',
  'अग्र्यानिक अलैँची',
  'मकै तथा कोदो',
  'धान बाली',
  'गहुँ तथा जौ',
  'रेन्बो ट्राउट',
  'हिमाली स्याउ',
  'बन्दा तथा काउली',
  'अदुवा / बेसार',
  'फापर',
];

export const LOCAL_LIVESTOCK_PRESETS = [
  { key: 'गाई / बाच्छाबाच्छी', label: 'गाई / बाच्छाबाच्छी', icon: '🐄', unit: 'वटा' },
  { key: 'भैंसी / राँगा', label: 'भैंसी / राँगा', icon: '🐃', unit: 'वटा' },
  { key: 'बाख्रा / खसी / बोका', label: 'बाख्रा / खसी', icon: '🐐', unit: 'वटा' },
  { key: 'याक / चौँरी', label: 'याक / चौँरी (Alpine)', icon: '🐂', unit: 'वटा' },
  { key: 'कुखुरा / हाँस', label: 'कुखुरा / हाँस', icon: '🐔', unit: 'वटा' },
  { key: 'सुँगुर / बङ्गुर', label: 'सुँगुर / बङ्गुर', icon: '🐖', unit: 'वटा' },
  { key: 'भेडा / च्याङ्ग्रा', label: 'भेडा / च्याङ्ग्रा', icon: '🐑', unit: 'वटा' },
  { key: 'माहुरीका घार', label: 'माहुरीका घार', icon: '🐝', unit: 'घार' },
  { key: 'रेन्बो ट्राउट पोखरी', label: 'ट्राउट पोखरी', icon: '🐟', unit: 'पोखरी' },
];

export const LOCAL_MACHINERY_OPTIONS = [
  'हाते ट्याक्टर / मिनि-टिलर',
  'थ्रेसर मेसिन',
  'प्लास्टिक टनेल / ग्रीनहाउस',
  'थोपा / स्प्रिंकलर सिँचाइ सेट',
  'घाँस काट्ने च्याफ कटर',
  'माटो परीक्षण किट',
];

// River Proximity and Flood/Landslide Risk Evaluation
export interface HazardAssessmentInput {
  riverName?: string;
  riverDistance?: 'lt30' | '30_100' | '100_250' | 'gt250' | 'none';
  slopeType?: 'flat' | 'moderate' | 'steep';
  hasActiveLandslide?: boolean;
  hasGroundCrack?: boolean;
  hasLandslideHistory?: boolean;
  hasFloodHistory?: boolean;
  hasRiverProtection?: boolean;
}

export const evaluateHazardRisk = (fields: HazardAssessmentInput) => {
  const {
    riverName = '',
    riverDistance = 'gt250',
    slopeType = 'flat',
    hasActiveLandslide = false,
    hasGroundCrack = false,
    hasLandslideHistory = false,
    hasFloodHistory = false,
    hasRiverProtection = false,
  } = fields;

  // 1. High Risk Check (पहिरो उच्च जोखिम)
  if (hasActiveLandslide || hasGroundCrack || (slopeType === 'steep' && hasLandslideHistory)) {
    const reasons: string[] = [];
    if (hasActiveLandslide) reasons.push('घर माथि/तल सक्रिय पहिरो');
    if (hasGroundCrack) reasons.push('जमिन वा घरमा धाँजा');
    if (slopeType === 'steep') reasons.push('अत्यधिक भिरालो जमिन (>३०°)');
    if (hasLandslideHistory) reasons.push('विगतको पहिरो इतिहास');
    return {
      riskLevel: 'high' as const,
      riskScore: 85,
      isAtRisk: true,
      riskDetails: `पहिरो उच्च जोखिम: ${reasons.join(', ')}`,
      label: 'पहिरो उच्च जोखिम (High Risk)',
      color: '#ef4444',
      badgeBg: 'rgba(239, 68, 68, 0.2)',
    };
  }

  // 2. Steep slope alone (>30 deg)
  if (slopeType === 'steep') {
    return {
      riskLevel: 'high' as const,
      riskScore: 75,
      isAtRisk: true,
      riskDetails: 'पहिरो उच्च जोखिम: अत्यधिक भिरालो जमिन (>३०° ढलान)',
      label: 'पहिरो उच्च जोखिम (High Risk)',
      color: '#ef4444',
      badgeBg: 'rgba(239, 68, 68, 0.2)',
    };
  }

  // 3. Medium Risk Check (नदी तटीय बाढी/कटान)
  if (riverDistance === 'lt30' || riverDistance === '30_100' || hasFloodHistory) {
    const reasons: string[] = [];
    if (riverName) reasons.push(`${riverName}`);
    if (riverDistance === 'lt30') reasons.push('नदीबाट दूरी ३० मिटर भित्र (अति उच्च कटान संवेदनशील)');
    else if (riverDistance === '30_100') reasons.push('नदीबाट दूरी ३०-१०० मिटर (तटीय कटान क्षेत्र)');
    if (hasFloodHistory) reasons.push('विगतमा बाढी/कटान परेको इतिहास');
    if (hasRiverProtection) reasons.push('तटबन्ध उपलब्ध');
    return {
      riskLevel: 'medium' as const,
      riskScore: 55,
      isAtRisk: true,
      riskDetails: `नदी तटीय मध्यम जोखिम: ${reasons.join(', ')}`,
      label: 'नदी तटीय मध्यम जोखिम (Medium Risk)',
      color: '#f97316',
      badgeBg: 'rgba(249, 115, 22, 0.2)',
    };
  }

  // 4. Low risk but in warning buffer (101-250m)
  if (riverDistance === '100_250') {
    return {
      riskLevel: 'low' as const,
      riskScore: 25,
      isAtRisk: false,
      riskDetails: `न्यून जोखिम (सतर्कता क्षेत्र): नदीबाट दूरी १०१-२५० मिटर (${riverName || 'नदी'})`,
      label: 'न्यून जोखिम / सतर्कता क्षेत्र (Safe/Buffer)',
      color: '#10b981',
      badgeBg: 'rgba(16, 185, 129, 0.2)',
    };
  }

  // 5. Safe / Low Risk
  return {
    riskLevel: 'low' as const,
    riskScore: 10,
    isAtRisk: false,
    riskDetails: 'सामान्य तथा सुरक्षित बस्ती क्षेत्र (Safe Terrain)',
    label: 'सुरक्षित / सामान्य क्षेत्र (Safe)',
    color: '#10b981',
    badgeBg: 'rgba(16, 185, 129, 0.2)',
  };
};
