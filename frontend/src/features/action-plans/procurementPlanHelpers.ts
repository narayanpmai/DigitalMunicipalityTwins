import React from 'react';
import type { ActionPlanItem } from '../../api/actionPlans';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';

export type ProcSubTab = 'app' | 'screening' | 'summary' | 'source_register';

const NEP_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
export const toNepaliNum = (val: string | number): string =>
  String(val).replace(/\d/g, (d) => NEP_DIGITS[Number(d)]);

export const formatBudgetAmt = (amt: number): string => {
  const v = Number(amt || 0);
  if (!v) return '-';
  return v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export const CATEGORY_LABELS: Record<string, string> = {
  works: 'निर्माण कार्य / पूँजीगत खरिद',
  goods: 'मालसामान खरिद',
  services: 'सेवा / परामर्श खरिद',
  program_review: 'कार्यक्रम / छनोट आवश्यक',
  non_procurement: 'गैर-खरिद (तलब/भत्ता/अनुदान)',
};

export const INCLUSION_LABELS: Record<string, { label: string; bg: string; fg: string; border: string }> = {
  included: { label: 'खरिद योजनामा समावेश', bg: '#ECFDF5', fg: '#065F46', border: '#A7F3D0' },
  pending_review: { label: 'पुष्टि गर्न बाँकी', bg: '#FFFBEB', fg: '#92400E', border: '#FDE68A' },
  excluded: { label: 'गैर-खरिद / हटाइएको', bg: '#F1F5F9', fg: '#475569', border: '#CBD5E1' },
};

export const METHOD_LABELS: Record<string, string> = {
  ncb: 'खुला बोलपत्र (NCB)',
  sq: 'सिलबन्दी दरभाउपत्र (SQ)',
  direct: 'सोझै खरिद / कोटेसन',
  users_committee: 'उपभोक्ता समिति',
  consulting: 'परामर्श सेवा (EOI/RFP)',
};

export const QUARTER_LABELS: Record<string, string> = {
  Q1: 'पहिलो त्रैमासिक',
  Q2: 'दोस्रो त्रैमासिक',
  Q3: 'तेस्रो त्रैमासिक',
  Q4: 'चौथो त्रैमासिक',
};

export const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.48rem 0.65rem',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  fontSize: '0.82rem',
  color: '#0F172A',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
};

export const labelStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: 700,
  color: '#1E293B',
  display: 'block',
  marginBottom: '0.25rem',
};

export interface ProcurementPlanFormState {
  branchName: string;
  costCenter: string;
  programTitle: string;
  subHeadNo: string;
  subSector: string;
  sourceOfFund: string;
  annualBudgetNpr: number;
  procurementCategory: string;
  procurementInclusion: string;
  isEgp: boolean;
  procurementMethod: string;
  packageNo: string;
  quarterFocus: string;
  estimateTargetDateBs: string;
  tenderPublishDateBs: string;
  contractTargetDateBs: string;
  completionTargetDateBs: string;
  implementationLocation: string;
  procurementDecisionNote: string;
}

export interface DisplayAppRow {
  rowKey: string;
  isMergedPackage: boolean;
  primaryItem: ActionPlanItem;
  memberItems: ActionPlanItem[];
  packageNo: string;
  programTitle: string;
  costCenterOrBranch: string;
  subHeadNo: string;
  category: string;
  sourceLabel: string;
  estimatedCost: number;
  method: string;
  isEgp: boolean;
  quarterFocus: string;
  estimateDate: string;
  tenderDate: string;
  contractDate: string;
  completionDate: string;
  location: string;
  branchName: string;
  decisionNote: string;
  freezeRisk: boolean;
}

export function buildOfficialAppPrintHtml(params: {
  palikaName: string;
  palikaProvince: string;
  palikaAddress: string;
  logoUrl: string;
  selectedFY: string;
  selectedBranch: string;
  appDisplayRows: DisplayAppRow[];
  appTotalCost: number;
}): string {
  const {
    palikaName,
    palikaProvince,
    palikaAddress,
    logoUrl,
    selectedFY,
    selectedBranch,
    appDisplayRows,
    appTotalCost,
  } = params;
  const branchLabel = selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू (एकीकृत)';
  const esc = (s: any) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const rowsHtml = appDisplayRows
    .map(
      (r, idx) => `
      <tr>
        <td class="c-center c-bold">${toNepaliNum(idx + 1)}</td>
        <td class="c-title">
          ${esc(r.programTitle)}
          ${r.isMergedPackage ? `<div class="sub-tag">एकीकृत प्याकेज (${toNepaliNum(r.memberItems.length)} स्रोत)</div>` : ''}
        </td>
        <td class="c-center">${esc(r.subHeadNo)}</td>
        <td class="c-left">${esc(CATEGORY_LABELS[r.category] || r.category)}</td>
        <td class="c-left">${esc(r.sourceLabel)}</td>
        <td class="c-num c-bold">${formatBudgetAmt(r.estimatedCost)}</td>
        <td class="c-center">${esc(METHOD_LABELS[r.method] || r.method)}${r.isEgp ? '<div class="egp-tag">e-GP</div>' : ''}</td>
        <td class="c-center">${esc(r.packageNo || '-')}</td>
        <td class="c-center">${esc(QUARTER_LABELS[r.quarterFocus] || r.quarterFocus)}</td>
        <td class="c-left">${r.estimateDate ? `अनुमान: ${esc(r.estimateDate)}<br/>` : ''}${r.tenderDate ? `सूचना: ${esc(r.tenderDate)}<br/>` : ''}${r.contractDate ? `सम्झौता: ${esc(r.contractDate)}` : '-'}</td>
        <td class="c-center">${esc(r.location || '-')}</td>
        <td class="c-left">${esc(r.branchName)}</td>
        <td class="c-left">${esc(r.decisionNote || '-')}</td>
      </tr>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  <title>वार्षिक खरिद योजना — ${esc(palikaName)} (${esc(selectedFY)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 landscape; margin: 8mm 7mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Noto Sans Devanagari', 'Kalimati', sans-serif; color: #0F172A; margin: 0; padding: 0; font-size: 8pt; line-height: 1.25; }
    .doc-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #1E293B; padding-bottom: 5px; margin-bottom: 6px; }
    .doc-header img { width: 48px; height: 48px; object-fit: contain; }
    .doc-header-center { text-align: center; flex: 1; }
    .doc-header-center .prov { font-size: 8pt; font-weight: 700; color: #B91C1C; }
    .doc-header-center .palika { font-size: 12.5pt; font-weight: 800; color: #0F172A; margin: 1px 0; }
    .doc-header-center .addr { font-size: 8pt; color: #334155; }
    .doc-title { text-align: center; font-weight: 800; font-size: 10pt; margin: 4px 0 2px; }
    .doc-law { text-align: center; font-size: 7.4pt; color: #334155; margin-bottom: 6px; }
    .doc-meta { display: flex; justify-content: space-between; font-size: 8pt; font-weight: 700; margin-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #334155; padding: 3px 3.5px; vertical-align: middle; word-wrap: break-word; }
    thead th { background: #E2E8F0; font-weight: 800; text-align: center; font-size: 7.4pt; }
    .c-center { text-align: center; font-size: 7.3pt; }
    .c-left { text-align: left; font-size: 7.2pt; }
    .c-title { text-align: left; font-size: 7.7pt; font-weight: 700; }
    .c-num { text-align: right; font-variant-numeric: tabular-nums; font-size: 7.5pt; }
    .c-bold { font-weight: 800; }
    .sub-tag { font-size: 6.7pt; color: #19478C; font-weight: 700; margin-top: 1px; }
    .egp-tag { display: inline-block; background: #DBEAFE; color: #1E40AF; border: 1px solid #93C5FD; padding: 0 3px; border-radius: 3px; font-size: 6.5pt; font-weight: 800; margin-top: 2px; }
    .summary-row td { background: #F1F5F9; font-weight: 800; font-size: 7.8pt; }
    .sig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; margin-top: 22px; text-align: center; font-size: 8.2pt; font-weight: 700; }
    .sig-line { border-top: 1px solid #0F172A; padding-top: 4px; margin-top: 26px; }
  </style>
</head>
<body>
  <div class="doc-header">
    <img src="${esc(logoUrl)}" alt="Logo" />
    <div class="doc-header-center">
      ${palikaProvince ? `<div class="prov">${esc(palikaProvince)}</div>` : ''}
      <div class="palika">${esc(palikaName)}</div>
      <div class="addr">${esc(palikaAddress)}</div>
    </div>
    <div style="width:48px;"></div>
  </div>
  <div class="doc-title">वार्षिक खरिद योजना (Annual Procurement Plan) — आर्थिक वर्ष ${esc(selectedFY)}</div>
  <div class="doc-law">(सार्वजनिक खरिद नियमावली, २०६४ को नियम ८ उपनियम (१) बमोजिम रु. १० लाखभन्दा बढी तथा विद्युतीय खरिद प्रणाली e-GP बाट गरिने खरिदहरूको एकीकृत योजना)</div>
  <div class="doc-meta">
    <span>शाखा / कार्यक्षेत्र: ${esc(branchLabel)}</span>
    <span>कुल खरिद प्याकेज/कार्यक्रम: ${toNepaliNum(appDisplayRows.length)} वटा • अनुमानित जम्मा लागत: रु. ${formatBudgetAmt(appTotalCost)}</span>
    <span>मिति: ${esc(getNepalTodayBs())}</span>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:26px;">क्र.सं.</th>
        <th style="width:17%;">खरिद/कार्यको नाम तथा विवरण</th>
        <th style="width:40px;">खर्च शीर्षक</th>
        <th style="width:8%;">खरिद प्रकार</th>
        <th style="width:11%;">बजेट स्रोत</th>
        <th style="width:68px;">अनुमानित लागत (रु.)</th>
        <th style="width:68px;">खरिद विधि / e-GP</th>
        <th style="width:64px;">प्याकेज नं.</th>
        <th style="width:52px;">सुरु त्रैमासिक</th>
        <th style="width:74px;">चरणबद्ध मिति</th>
        <th style="width:50px;">स्थान/वडा</th>
        <th style="width:9%;">जिम्मेवार शाखा</th>
        <th style="width:10%;">कैफियत/निर्णय</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="13" class="c-center" style="padding:18px;">वार्षिक खरिद योजनामा समावेश गरिएका कार्यक्रम फेला परेनन्।</td></tr>'}
      <tr class="summary-row">
        <td colspan="5" style="text-align:right;">कुल अनुमानित खरिद लागत (रु.)</td>
        <td class="c-num">${formatBudgetAmt(appTotalCost)}</td>
        <td colspan="7"></td>
      </tr>
    </tbody>
  </table>
  <div class="sig-grid">
    <div><div class="sig-line">तयार गर्ने (खरिद इकाइ / शाखा)</div></div>
    <div><div class="sig-line">पेश गर्ने (योजना / शाखा प्रमुख)</div></div>
    <div><div class="sig-line">स्वीकृत गर्ने (प्रमुख प्रशासकीय अधिकृत)</div></div>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 350); };</script>
</body>
</html>`;
}
