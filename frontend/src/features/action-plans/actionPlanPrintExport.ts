import type { ActionPlanItem, QuarterlyRollupResponse } from '../../api/actionPlans';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';
import {
  FISCAL_MONTHS_OFFICIAL,
  formatBudgetAmt,
  getEffectiveScheduleMonths,
  toNepaliNum,
} from './actionPlanConstants';

export interface ThreeSheetExportParams {
  palikaName: string;
  palikaAddress: string;
  selectedFY: string;
  selectedBranch: string;
  plans: ActionPlanItem[];
  sourceBudgetRows: ActionPlanItem[];
  sourceTotals: { q1: number; q2: number; q3: number; q4: number; total: number };
  filteredSourceSummary: Array<{
    sourceOfFund: string;
    planCount: number;
    q1Total: number;
    q2Total: number;
    q3Total: number;
    q4Total: number;
    totalBudgetNpr: number;
  }>;
}

export const exportThreeSheetExcel = async ({
  palikaName,
  palikaAddress,
  selectedFY,
  selectedBranch,
  plans,
  sourceBudgetRows,
  sourceTotals,
  filteredSourceSummary,
}: ThreeSheetExportParams): Promise<void> => {
    const XLSX = await import('xlsx');
    const branchLabel = selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू';
    const wb = XLSX.utils.book_new();

    // Sheet 1: वार्षिक कार्ययोजना (24 columns matching Google Sheet)
    const sheet1Rows: any[][] = [
      [palikaName],
      [palikaAddress],
      [`वार्षिक कार्ययोजना तथा समय तालिका — आर्थिक वर्ष ${selectedFY} (${branchLabel})`],
      ['नोट: त्रैमासिक बजेट विनियोजन भएको अवधिका तीनै महिनामा ✓ स्वतः देखिन्छ। जिम्मेवार शाखा/पदाधिकारी र कैफियत सम्बन्धित शाखाले भर्नुहोस्।'],
      [],
      [
        'क्र.सं.',
        'क्रियाकलाप / कार्यक्रम',
        'उप क्षेत्र',
        'इकाइ',
        'लक्ष्य',
        'कुल बजेट (रु.)',
        ...FISCAL_MONTHS_OFFICIAL.map((m) => m.label),
        'जिम्मेवारी (कसले गर्ने?)',
        'कैफियत',
        'पहिलो त्रैमासिक',
        'दोस्रो त्रैमासिक',
        'तेस्रो त्रैमासिक',
        'चौथो त्रैमासिक',
      ],
      ...plans.map((p, idx) => {
        const months = getEffectiveScheduleMonths(p);
        return [
          p.activityCode || toNepaliNum(idx + 1),
          p.programTitle,
          p.subSector || p.sector || '',
          p.isHeading ? '' : (p.measurableUnit || ''),
          p.isHeading ? '' : Number(p.annualPhysicalTarget || 0),
          p.isHeading ? '' : Number(p.annualBudgetNpr || 0),
          ...FISCAL_MONTHS_OFFICIAL.map((m) => (!p.isHeading && months.includes(m.num) ? '✓' : '')),
          p.isHeading ? '' : (p.branchName || ''),
          p.remarks || '',
          Number(p.q1FinancialTarget || 0),
          Number(p.q2FinancialTarget || 0),
          Number(p.q3FinancialTarget || 0),
          Number(p.q4FinancialTarget || 0),
        ];
      }),
    ];
    const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
    XLSX.utils.book_append_sheet(wb, ws1, 'वार्षिक कार्ययोजना');

    // Sheet 2: बजेट स्रोत विवरण (12 columns matching Google Sheet)
    const sheet2Rows: any[][] = [
      [`${palikaName} | आ.व. ${selectedFY} को बजेट स्रोत विवरण (${branchLabel})`],
      ['मूल बजेट Excel बाट आयात गरिएको स्रोतगत विवरण।'],
      [],
      [
        'क्र.सं.',
        'कार्यक्रम/आयोजनाको नाम',
        'उप क्षेत्र',
        'खर्च शीर्षक',
        'स्रोत',
        'लक्ष्य',
        'इकाइ',
        'पहिलो त्रैमासिक',
        'दोस्रो त्रैमासिक',
        'तेस्रो त्रैमासिक',
        'चौथो त्रैमासिक',
        'जम्मा बजेट',
      ],
      ...sourceBudgetRows.map((p, idx) => [
        p.activityCode || toNepaliNum(idx + 1),
        p.programTitle,
        p.subSector || p.sector || '',
        p.subHeadNo || '',
        p.sourceOfFund || '',
        Number(p.annualPhysicalTarget || 0),
        p.measurableUnit || '',
        Number(p.q1FinancialTarget || 0),
        Number(p.q2FinancialTarget || 0),
        Number(p.q3FinancialTarget || 0),
        Number(p.q4FinancialTarget || 0),
        Number(p.annualBudgetNpr || 0),
      ]),
      [
        '',
        'कुल जम्मा',
        '',
        '',
        '',
        '',
        '',
        sourceTotals.q1,
        sourceTotals.q2,
        sourceTotals.q3,
        sourceTotals.q4,
        sourceTotals.total,
      ],
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
    XLSX.utils.book_append_sheet(wb, ws2, 'बजेट स्रोत विवरण');

    // Sheet 3: सारांश (Matching Google Sheet Summary + Source breakdown)
    const sheet3Rows: any[][] = [
      [`${palikaName} — वार्षिक कार्ययोजना बजेट सारांश (आ.व. ${selectedFY})`],
      [],
      ['विवरण', 'परिमाण'],
      ['शाखा / क्षेत्र', branchLabel],
      ['कुल क्रियाकलाप संख्या', sourceBudgetRows.length],
      ['कुल बजेट विनियोजन (रु.)', sourceTotals.total],
      ['पहिलो त्रैमासिक (रु.)', sourceTotals.q1],
      ['दोस्रो त्रैमासिक (रु.)', sourceTotals.q2],
      ['तेस्रो त्रैमासिक (रु.)', sourceTotals.q3],
      ['चौथो त्रैमासिक (रु.)', sourceTotals.q4],
      [],
      ['स्रोतगत सारांश', 'कार्यक्रम संख्या', 'पहिलो त्रैमासिक', 'दोस्रो त्रैमासिक', 'तेस्रो त्रैमासिक', 'चौथो त्रैमासिक', 'जम्मा बजेट'],
      ...filteredSourceSummary.map((s) => [
        s.sourceOfFund,
        s.planCount,
        s.q1Total,
        s.q2Total,
        s.q3Total,
        s.q4Total,
        s.totalBudgetNpr,
      ]),
    ];
    const ws3 = XLSX.utils.aoa_to_sheet(sheet3Rows);
    XLSX.utils.book_append_sheet(wb, ws3, 'सारांश');

    XLSX.writeFile(wb, `Annual_WorkPlan_SourceBudget_${selectedFY.replace('/', '-')}.xlsx`);
};

export interface PrintSourceBudgetParams {
  palikaName: string;
  palikaProvince: string;
  palikaAddress: string;
  logoUrl: string;
  selectedFY: string;
  selectedBranch: string;
  selectedSource: string;
  selectedSubSector: string;
  sourceBudgetRows: ActionPlanItem[];
  sourceTotals: { q1: number; q2: number; q3: number; q4: number; total: number };
}

export const printSourceBudget = ({
  palikaName,
  palikaProvince,
  palikaAddress,
  logoUrl,
  selectedFY,
  selectedBranch,
  selectedSource,
  selectedSubSector,
  sourceBudgetRows,
  sourceTotals,
}: PrintSourceBudgetParams): void => {
    const branchLabel = selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू (एकीकृत)';
    const sourceFilterLabel = selectedSource !== 'all' ? ` • स्रोत: ${selectedSource}` : '';
    const subSectorFilterLabel = selectedSubSector !== 'all' ? ` • उप क्षेत्र: ${selectedSubSector}` : '';
    const esc = (s: any) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsHtml = sourceBudgetRows
      .map((p, idx) => {
        const code = p.activityCode ? esc(p.activityCode) : toNepaliNum(idx + 1);
        return `
          <tr>
            <td class="c-center c-bold">${code}</td>
            <td class="c-title">${esc(p.programTitle)}</td>
            <td class="c-left">${esc(p.subSector || p.sector || '')}</td>
            <td class="c-center">${esc(p.subHeadNo || '')}</td>
            <td class="c-left">${esc(p.sourceOfFund || '')}</td>
            <td class="c-center">${Number(p.annualPhysicalTarget || 0) > 0 ? toNepaliNum(Number(p.annualPhysicalTarget)) : ''}</td>
            <td class="c-center">${esc(p.measurableUnit || '')}</td>
            <td class="c-num">${formatBudgetAmt(Number(p.q1FinancialTarget || 0))}</td>
            <td class="c-num">${formatBudgetAmt(Number(p.q2FinancialTarget || 0))}</td>
            <td class="c-num">${formatBudgetAmt(Number(p.q3FinancialTarget || 0))}</td>
            <td class="c-num">${formatBudgetAmt(Number(p.q4FinancialTarget || 0))}</td>
            <td class="c-num c-bold">${formatBudgetAmt(Number(p.annualBudgetNpr || 0))}</td>
          </tr>
        `;
      })
      .join('');

    const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  <title>बजेट स्रोत विवरण — ${esc(branchLabel)} (${esc(selectedFY)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 landscape; margin: 8mm 7mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Noto Sans Devanagari', 'Kalimati', sans-serif; color: #0F172A; margin: 0; padding: 0; font-size: 8.5pt; line-height: 1.28; }
    .doc-header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #1E293B; padding-bottom: 5px; margin-bottom: 6px; }
    .doc-header img { width: 48px; height: 48px; object-fit: contain; }
    .doc-header-center { text-align: center; flex: 1; }
    .doc-header-center .prov { font-size: 8pt; font-weight: 700; color: #B91C1C; }
    .doc-header-center .palika { font-size: 12.5pt; font-weight: 800; color: #0F172A; margin: 1px 0; }
    .doc-header-center .addr { font-size: 8pt; color: #334155; }
    .doc-title { text-align: center; font-weight: 800; font-size: 10pt; margin: 4px 0 2px; }
    .doc-sub { text-align: center; font-size: 8pt; color: #475569; margin-bottom: 6px; }
    .doc-meta { display: flex; justify-content: space-between; font-size: 8pt; font-weight: 700; margin-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #334155; padding: 2.5px 4px; vertical-align: middle; word-wrap: break-word; }
    thead th { background: #E2E8F0; font-weight: 800; text-align: center; font-size: 7.8pt; }
    .c-center { text-align: center; }
    .c-left { text-align: left; font-size: 7.6pt; }
    .c-title { text-align: left; font-size: 8pt; font-weight: 600; }
    .c-num { text-align: right; font-variant-numeric: tabular-nums; font-size: 7.7pt; }
    .c-bold { font-weight: 800; }
    .summary-row td { background: #F1F5F9; font-weight: 800; font-size: 8pt; }
    .sig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px; margin-top: 22px; text-align: center; font-size: 8.5pt; font-weight: 700; }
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
  <div class="doc-title">आर्थिक वर्ष ${esc(selectedFY)} को बजेट स्रोत विवरण (त्रैमासिक विभाजन)</div>
  <div class="doc-sub">मूल बजेट Excel बाट आयात गरिएको स्रोतगत विवरण • शाखा: ${esc(branchLabel)}${esc(sourceFilterLabel)}${esc(subSectorFilterLabel)}</div>
  <div class="doc-meta">
    <span>कुल कार्यक्रम: ${toNepaliNum(sourceBudgetRows.length)} वटा</span>
    <span>कुल बजेट: रु. ${formatBudgetAmt(sourceTotals.total)}</span>
    <span>मिति: ${esc(getNepalTodayBs())}</span>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:32px;">क्र.सं.</th>
        <th style="width:22%;">कार्यक्रम/आयोजनाको नाम</th>
        <th style="width:11%;">उप क्षेत्र</th>
        <th style="width:46px;">खर्च शीर्षक</th>
        <th style="width:15%;">स्रोत</th>
        <th style="width:34px;">लक्ष्य</th>
        <th style="width:36px;">इकाइ</th>
        <th style="width:72px;">पहिलो त्रैमासिक</th>
        <th style="width:72px;">दोस्रो त्रैमासिक</th>
        <th style="width:72px;">तेस्रो त्रैमासिक</th>
        <th style="width:72px;">चौथो त्रैमासिक</th>
        <th style="width:78px;">जम्मा बजेट</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="12" class="c-center" style="padding:16px;">विवरण फेला परेन।</td></tr>'}
      <tr class="summary-row">
        <td colspan="7" style="text-align:right;">कुल जम्मा (रु.)</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.q1)}</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.q2)}</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.q3)}</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.q4)}</td>
        <td class="c-num">${formatBudgetAmt(sourceTotals.total)}</td>
      </tr>
    </tbody>
  </table>
  <div class="sig-grid">
    <div><div class="sig-line">तयार गर्ने</div></div>
    <div><div class="sig-line">पेश गर्ने (शाखा प्रमुख)</div></div>
    <div><div class="sig-line">स्वीकृत गर्ने (प्रमुख प्रशासकीय अधिकृत)</div></div>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 350); };</script>
</body>
</html>`;
    const win = window.open('', '_blank', 'width=1200,height=800');
    if (!win) {
      window.print();
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
};

export interface PrintOfficialWorkPlanParams {
  palikaName: string;
  palikaProvince: string;
  palikaAddress: string;
  logoUrl: string;
  selectedFY: string;
  selectedBranch: string;
  plans: ActionPlanItem[];
}

export const printOfficialWorkPlan = ({
  palikaName,
  palikaProvince,
  palikaAddress,
  logoUrl,
  selectedFY,
  selectedBranch,
  plans,
}: PrintOfficialWorkPlanParams): void => {
    const branchLabel = selectedBranch !== 'all' ? selectedBranch : 'सबै शाखाहरू (एकीकृत)';
    const totalBudgetSum = plans.reduce((acc, item) => acc + Number(item.annualBudgetNpr || 0), 0);
    const esc = (s: any) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsHtml = plans
      .map((p, idx) => {
        const isHead = Boolean(p.isHeading);
        const code = p.activityCode ? esc(p.activityCode) : toNepaliNum(idx + 1);
        const months = getEffectiveScheduleMonths(p);
        const unit = isHead ? '' : esc(p.measurableUnit || '');
        const target = isHead
          ? ''
          : Number(p.annualPhysicalTarget || 0) > 0
            ? toNepaliNum(Number(p.annualPhysicalTarget))
            : '';
        const budgetText =
          !isHead && Number(p.annualBudgetNpr || 0) > 0
            ? `<div class="budget-sub">बजेट: रु. ${toNepaliNum(Number(p.annualBudgetNpr).toLocaleString('en-IN'))}</div>`
            : '';
        const resp = isHead ? '' : esc(p.branchName || '');
        const rem = esc(p.remarks || '');
        const monthCells = FISCAL_MONTHS_OFFICIAL.map((m) => {
          const active = !isHead && months.includes(m.num);
          return `<td class="m-cell ${active ? 'm-active' : ''}"></td>`;
        }).join('');

        return `
          <tr class="${isHead ? 'heading-row' : ''}">
            <td class="c-center c-bold">${code}</td>
            <td class="c-title">${esc(p.programTitle)}${budgetText}</td>
            <td class="c-center">${unit}</td>
            <td class="c-center">${target}</td>
            ${monthCells}
            <td class="c-center c-resp">${resp}</td>
            <td class="c-rem">${rem}</td>
          </tr>
        `;
      })
      .join('');

    const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  <title>वार्षिक कार्ययोजना — ${esc(branchLabel)} (${esc(selectedFY)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 9mm 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      font-family: 'Noto Sans Devanagari', 'Kalimati', sans-serif;
      color: #0F172A;
      margin: 0;
      padding: 0;
      font-size: 9.5pt;
      line-height: 1.3;
    }
    .doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #1E293B;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }
    .doc-header img { width: 52px; height: 52px; object-fit: contain; }
    .doc-header-center { text-align: center; flex: 1; }
    .doc-header-center .prov { font-size: 8.5pt; font-weight: 700; color: #B91C1C; }
    .doc-header-center .palika { font-size: 13pt; font-weight: 800; color: #0F172A; margin: 1px 0; }
    .doc-header-center .addr { font-size: 8.5pt; color: #334155; }
    .doc-title-bar {
      text-align: center;
      margin: 6px 0 8px;
      font-weight: 800;
      font-size: 10.5pt;
    }
    .doc-meta {
      display: flex;
      justify-content: space-between;
      font-size: 8.8pt;
      margin-bottom: 6px;
      font-weight: 700;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    th, td {
      border: 1px solid #1E293B;
      padding: 3px 4px;
      vertical-align: middle;
      word-wrap: break-word;
    }
    thead th {
      background: #F1F5F9;
      font-weight: 800;
      text-align: center;
      font-size: 8.2pt;
    }
    .month-th {
      width: 19px;
      height: 54px;
      padding: 2px 1px;
      vertical-align: bottom;
    }
    .month-th span {
      display: inline-block;
      writing-mode: vertical-rl;
      transform: rotate(180deg);
      font-size: 7.5pt;
      font-weight: 700;
      white-space: nowrap;
    }
    .m-cell { width: 19px; padding: 0; }
    .m-active { background: #64748B !important; }
    .heading-row td { background: #E2E8F0 !important; font-weight: 800; }
    .c-center { text-align: center; }
    .c-bold { font-weight: 700; }
    .c-title { text-align: left; font-size: 8.5pt; }
    .c-resp { font-size: 7.8pt; }
    .c-rem { font-size: 7.8pt; }
    .budget-sub { font-size: 7.2pt; color: #334155; font-weight: 600; margin-top: 1px; }
    .summary-row td { background: #F8FAFC; font-weight: 800; font-size: 8.5pt; }
    .sig-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
      margin-top: 28px;
      font-size: 8.5pt;
      text-align: center;
      page-break-inside: avoid;
    }
    .sig-line { border-top: 1px dotted #1E293B; padding-top: 4px; margin-top: 28px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="doc-header">
    <img src="${esc(logoUrl)}" alt="" />
    <div class="doc-header-center">
      <div class="prov">${esc(palikaProvince || 'स्थानीय सरकार')}</div>
      <div class="palika">${esc(palikaName)}</div>
      <div class="addr">${esc(palikaAddress)}</div>
    </div>
    <div style="width:52px;"></div>
  </div>
  <div class="doc-title-bar">आर्थिक वर्ष ${esc(selectedFY)} — वार्षिक कार्ययोजना तथा समय तालिका</div>
  <div class="doc-meta">
    <span>शाखा / इकाइ: ${esc(branchLabel)}</span>
    <span>कुल क्रियाकलाप: ${toNepaliNum(plans.length)} • कुल बजेट: रु. ${toNepaliNum(totalBudgetSum.toLocaleString('en-IN'))}</span>
    <span>मिति: ${esc(getNepalTodayBs())}</span>
  </div>
  <table>
    <thead>
      <tr>
        <th rowspan="2" style="width: 34px;">क्र.सं.</th>
        <th rowspan="2">क्रियाकलाप</th>
        <th rowspan="2" style="width: 38px;">इकाइ</th>
        <th rowspan="2" style="width: 40px;">लक्ष्य</th>
        <th colspan="12">समय तालिका</th>
        <th rowspan="2" style="width: 78px;">जिम्मेवारी (कसले गर्ने ?)</th>
        <th rowspan="2" style="width: 58px;">कैफियत</th>
      </tr>
      <tr>
        ${FISCAL_MONTHS_OFFICIAL.map((m) => `<th class="month-th"><span>${m.label}</span></th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="18" class="c-center" style="padding:18px;">यस शाखामा कार्ययोजना प्रविष्ट गरिएको छैन।</td></tr>'}
      ${totalBudgetSum > 0 ? `<tr class="summary-row"><td colspan="2" style="text-align:right;">जम्मा विनियोजित बजेट</td><td colspan="16">रु. ${toNepaliNum(totalBudgetSum.toLocaleString('en-IN'))}</td></tr>` : ''}
    </tbody>
  </table>
  <div class="sig-grid">
    <div><div class="sig-line">तयार गर्ने</div></div>
    <div><div class="sig-line">पेश गर्ने (शाखा प्रमुख)</div></div>
    <div><div class="sig-line">स्वीकृत गर्ने (प्रमुख प्रशासकीय अधिकृत)</div></div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 350);
    };
  </script>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=1000,height=800');
    if (!win) {
      window.print();
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
};

export const exportQuarterlyRollupExcel = async (
  rollupData: QuarterlyRollupResponse | undefined,
  selectedFY: string,
  selectedQuarter: string
): Promise<void> => {
  if (!rollupData) return;
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(rollupData.branches);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Quarterly_Progress');
  XLSX.writeFile(wb, `Quarterly_Report_${selectedFY.replace('/', '-')}_${selectedQuarter}.xlsx`);
};
