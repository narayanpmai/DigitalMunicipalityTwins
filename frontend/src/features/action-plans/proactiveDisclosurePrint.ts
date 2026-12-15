import type {
  BranchQuarterlyReportItem,
  ProactiveDisclosureItem,
} from '../../api/actionPlans';
import { getNepalTodayBs } from '../../utils/nepaliCalendar';

const NEP_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
export const toNepaliDigits = (val: string | number): string =>
  String(val ?? '').replace(/\d/g, (d) => NEP_DIGITS[Number(d)]);

export const formatNprNepali = (amt: number): string => {
  const v = Number(amt || 0);
  if (v >= 10_000_000) return `रु. ${toNepaliDigits((v / 10_000_000).toFixed(2))} करोड`;
  if (v >= 100_000) return `रु. ${toNepaliDigits((v / 100_000).toFixed(2))} लाख`;
  return `रु. ${toNepaliDigits(Math.round(v).toLocaleString('en-IN'))}`;
};

export const NEPAL_QUARTERS: Array<{
  code: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  titleNp: string;
  monthsNp: string;
  labelNp: string;
}> = [
  {
    code: 'Q1',
    titleNp: 'प्रथम त्रैमासिक',
    monthsNp: 'साउन, भदौ र असोज',
    labelNp: 'प्रथम त्रैमासिक: साउन, भदौ र असोज',
  },
  {
    code: 'Q2',
    titleNp: 'दोस्रो त्रैमासिक',
    monthsNp: 'कात्तिक, मङ्सिर र पुस',
    labelNp: 'दोस्रो त्रैमासिक: कात्तिक, मङ्सिर र पुस',
  },
  {
    code: 'Q3',
    titleNp: 'तेस्रो त्रैमासिक',
    monthsNp: 'माघ, फागुन र चैत',
    labelNp: 'तेस्रो त्रैमासिक: माघ, फागुन र चैत',
  },
  {
    code: 'Q4',
    titleNp: 'चौथो त्रैमासिक',
    monthsNp: 'वैशाख, जेठ र असार',
    labelNp: 'चौथो त्रैमासिक: वैशाख, जेठ र असार',
  },
];

const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export interface PrintLetterheadMeta {
  palikaName: string;
  palikaProvince?: string;
  palikaAddress?: string;
  logoUrl?: string;
}

export function printProactiveDisclosurePdf(
  disclosure: ProactiveDisclosureItem,
  meta: PrintLetterheadMeta
): void {
  const logo =
    meta.logoUrl ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/180px-Emblem_of_Nepal.svg.png';
  const fin = disclosure.financialSummary || {};
  const gov = disclosure.serviceGovernance || {};
  const branches = disclosure.branchReports || [];
  const items = disclosure.disclosureItems || [];
  const printDate = disclosure.publishedDateBs || getNepalTodayBs();

  const branchRowsHtml = branches
    .map(
      (b, idx) => `
      <tr>
        <td class="c-center">${toNepaliDigits(idx + 1)}</td>
        <td>
          <strong>${esc(b.branchName)}</strong>
          ${b.branchHeadName ? `<div class="sub">शाखा प्रमुख: ${esc(b.branchHeadName)}</div>` : ''}
        </td>
        <td>
          <div>${esc(b.majorActivitiesSummary || '—')}</div>
          ${b.servicesDeliveredSummary ? `<div class="sub"><strong>सेवा प्रवाह:</strong> ${esc(b.servicesDeliveredSummary)}</div>` : ''}
          ${b.procurementContractsSummary ? `<div class="sub"><strong>खरिद/सम्झौता:</strong> ${esc(b.procurementContractsSummary)}</div>` : ''}
          ${b.decisionsAndPoliciesSummary ? `<div class="sub"><strong>निर्णय/कार्यविधि:</strong> ${esc(b.decisionsAndPoliciesSummary)}</div>` : ''}
        </td>
        <td class="c-center">${toNepaliDigits(b.beneficiariesCount || 0)}</td>
        <td class="c-right">${formatNprNepali(b.allocatedBudgetNpr || 0)}</td>
        <td class="c-right"><strong>${formatNprNepali(b.expenditureNpr || 0)}</strong><div class="sub">(${toNepaliDigits(b.financialProgressPercent || 0)}%)</div></td>
        <td class="c-center"><strong>${toNepaliDigits(b.physicalProgressPercent || 0)}%</strong></td>
      </tr>
    `
    )
    .join('');

  const section5RowsHtml = items
    .map(
      (it) => `
      <tr>
        <td class="c-center c-bold" style="width:36px;">${toNepaliDigits(it.no)}</td>
        <td class="c-bold" style="width:28%;">${esc(it.title)}</td>
        <td>${esc(it.summary)}</td>
        <td class="c-center" style="width:72px;">${esc(it.status || 'प्रकाशित')}</td>
      </tr>
    `
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  <title>${esc(disclosure.title)} — ${esc(meta.palikaName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 11mm 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      font-family: 'Noto Sans Devanagari', 'Kalimati', sans-serif;
      color: #0F172A;
      margin: 0;
      font-size: 9.2pt;
      line-height: 1.42;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2.5px solid #0F4C81;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .header img { width: 62px; height: 62px; object-fit: contain; }
    .header-center { text-align: center; flex: 1; padding: 0 10px; }
    .prov { font-size: 8.5pt; font-weight: 700; color: #B91C1C; }
    .palika { font-size: 14.5pt; font-weight: 800; color: #0F4C81; margin: 2px 0; }
    .addr { font-size: 8.5pt; color: #334155; }
    .badge {
      display: inline-block;
      margin-top: 6px;
      padding: 3px 12px;
      border-radius: 999px;
      background: #EFF6FF;
      border: 1px solid #BFDBFE;
      color: #0F4C81;
      font-weight: 800;
      font-size: 9.5pt;
    }
    .meta-bar {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 6px 10px;
      font-size: 8.4pt;
      margin-bottom: 10px;
    }
    .legal-box {
      background: #FEF2F2;
      border-left: 4px solid #DC2626;
      padding: 7px 10px;
      font-size: 8.5pt;
      margin-bottom: 10px;
    }
    .summary-box {
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 6px;
      padding: 8px 10px;
      margin-bottom: 12px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-bottom: 12px;
    }
    .kpi {
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 6px 8px;
      text-align: center;
      background: #FFFFFF;
    }
    .kpi .k { font-size: 7.5pt; color: #475569; font-weight: 700; }
    .kpi .v { font-size: 10.5pt; color: #0F4C81; font-weight: 800; margin-top: 2px; }
    h3 {
      font-size: 10.2pt;
      color: #0F4C81;
      border-bottom: 1.5px solid #CBD5E1;
      padding-bottom: 3px;
      margin: 12px 0 6px;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th, td { border: 1px solid #94A3B8; padding: 4.5px 5.5px; vertical-align: top; font-size: 8.2pt; }
    thead th { background: #0F4C81; color: #FFFFFF; font-weight: 700; text-align: center; }
    .c-center { text-align: center; }
    .c-right { text-align: right; }
    .c-bold { font-weight: 700; }
    .sub { font-size: 7.5pt; color: #475569; margin-top: 2px; }
    .officer-box {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 16px;
      page-break-inside: avoid;
    }
    .sig-card {
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      padding: 10px 12px;
      text-align: center;
      font-size: 8.4pt;
    }
    .sig-line { border-top: 1px dotted #1E293B; margin-top: 32px; padding-top: 4px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="header">
    <img src="${esc(logo)}" alt="" />
    <div class="header-center">
      <div class="prov">${esc(meta.palikaProvince || 'स्थानीय सरकार')}</div>
      <div class="palika">${esc(meta.palikaName)}</div>
      <div class="addr">${esc(meta.palikaAddress || '')}</div>
      <div class="badge">स्वतः प्रकाशन (Proactive Disclosure) — सूचनाको हकसम्बन्धी ऐन, २०६४ (दफा ५)</div>
    </div>
    <div style="width:62px;"></div>
  </div>

  <div class="meta-bar">
    <span><strong>आर्थिक वर्ष:</strong> ${esc(disclosure.fiscalYear)}</span>
    <span><strong>त्रैमासिक अवधि:</strong> ${esc(disclosure.periodLabelNp || disclosure.quarter)}</span>
    <span><strong>प्रकाशन मिति (वि.सं.):</strong> ${esc(printDate)}</span>
    <span><strong>स्थिति:</strong> ${disclosure.publishStatus === 'published' ? 'आधिकारिक प्रकाशित' : 'मस्यौदा'}</span>
  </div>

  <div class="legal-box">
    <strong>कानूनी आधार:</strong> ${esc(disclosure.legalBasis)}
  </div>

  <div class="summary-box">
    <strong>त्रैमासिक कार्यकारी सारांश:</strong><br/>
    ${esc(disclosure.executiveSummary)}
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="k">प्रतिवेदन पेश गर्ने शाखा</div>
      <div class="v">${toNepaliDigits(fin.reportingBranchesCount || 0)} / ${toNepaliDigits(fin.totalBranchesCount || gov.totalBranches || 0)}</div>
    </div>
    <div class="kpi">
      <div class="k">त्रैमासिक खर्च / लक्ष्य</div>
      <div class="v">${formatNprNepali(fin.quarterlyExpenditureNpr || 0)}</div>
    </div>
    <div class="kpi">
      <div class="k">औसत भौतिक प्रगति</div>
      <div class="v">${toNepaliDigits(fin.avgPhysicalProgressPercent || 0)}%</div>
    </div>
    <div class="kpi">
      <div class="k">प्रत्यक्ष लाभग्राही</div>
      <div class="v">${toNepaliDigits(fin.totalBeneficiaries || 0)} जना</div>
    </div>
  </div>

  <h3>१. शाखागत त्रैमासिक काम, कारबाही, सेवा प्रवाह तथा प्रगति विवरण</h3>
  <table>
    <thead>
      <tr>
        <th style="width:28px;">क्र.सं.</th>
        <th style="width:17%;">शाखा</th>
        <th>प्रमुख सम्पादित काम, सेवा प्रवाह, खरिद र निर्णय विवरण</th>
        <th style="width:54px;">लाभग्राही</th>
        <th style="width:82px;">लक्ष्य बजेट</th>
        <th style="width:82px;">यथार्थ खर्च</th>
        <th style="width:52px;">भौतिक %</th>
      </tr>
    </thead>
    <tbody>
      ${branchRowsHtml || '<tr><td colspan="7" class="c-center" style="padding:14px;">शाखागत विवरण संलग्न छैन।</td></tr>'}
    </tbody>
  </table>

  <h3>२. सूचनाको हकसम्बन्धी ऐन, २०६४ को दफा ५ बमोजिम २० बुँदे स्वतः प्रकाशन विवरण</h3>
  <table>
    <thead>
      <tr>
        <th>क्र.सं.</th>
        <th>अनिवार्य सार्वजनिक विवरणको शीर्षक</th>
        <th>अद्यावधिक विवरण</th>
        <th>अवस्था</th>
      </tr>
    </thead>
    <tbody>
      ${section5RowsHtml}
    </tbody>
  </table>

  <div class="officer-box">
    <div class="sig-card">
      <div><strong>तयार तथा प्रमाणित गर्ने (सूचना अधिकारी)</strong></div>
      <div class="sig-line">${esc(disclosure.informationOfficerName || 'सूचना अधिकारी')}</div>
      <div>${esc(disclosure.informationOfficerDesignation || 'सूचना अधिकारी')}</div>
      ${disclosure.informationOfficerPhone ? `<div>फोन: ${esc(disclosure.informationOfficerPhone)}</div>` : ''}
      ${disclosure.informationOfficerEmail ? `<div>इमेल: ${esc(disclosure.informationOfficerEmail)}</div>` : ''}
    </div>
    <div class="sig-card">
      <div><strong>स्वीकृत गर्ने (कार्यालय प्रमुख)</strong></div>
      <div class="sig-line">${esc(disclosure.caoName || 'प्रमुख प्रशासकीय अधिकृत')}</div>
      <div>प्रमुख प्रशासकीय अधिकृत</div>
      <div>${esc(meta.palikaName)}</div>
    </div>
  </div>

  <script>window.onload = function() { setTimeout(function() { window.print(); }, 350); };</script>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1024,height=840');
  if (!win) {
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function printBranchQuarterlyReportPdf(
  report: BranchQuarterlyReportItem,
  meta: PrintLetterheadMeta
): void {
  const logo =
    meta.logoUrl ||
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/180px-Emblem_of_Nepal.svg.png';
  const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  <title>त्रैमासिक प्रगति प्रतिवेदन — ${esc(report.branchName)} (${esc(report.quarter)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Noto Sans Devanagari', 'Kalimati', sans-serif; color: #0F172A; font-size: 9.8pt; line-height: 1.5; margin: 0; }
    .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #0F4C81; padding-bottom: 8px; margin-bottom: 12px; }
    .header img { width: 58px; height: 58px; object-fit: contain; }
    .center { text-align: center; flex: 1; }
    .palika { font-size: 14pt; font-weight: 800; color: #0F4C81; }
    .sub { font-size: 8.6pt; color: #475569; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; }
    th, td { border: 1px solid #94A3B8; padding: 6px 8px; vertical-align: top; }
    th { background: #F1F5F9; text-align: left; width: 28%; font-weight: 700; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 32px; text-align: center; }
    .sig-line { border-top: 1px dotted #1E293B; margin-top: 32px; padding-top: 4px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="header">
    <img src="${esc(logo)}" alt="" />
    <div class="center">
      <div class="sub">${esc(meta.palikaProvince || 'स्थानीय सरकार')}</div>
      <div class="palika">${esc(meta.palikaName)}</div>
      <div class="sub">${esc(meta.palikaAddress || '')}</div>
      <div style="font-weight:800; color:#B91C1C; margin-top:4px;">शाखागत त्रैमासिक प्रगति प्रतिवेदन (स्वतः प्रकाशनका लागि)</div>
    </div>
    <div style="width:58px;"></div>
  </div>
  <table>
    <tr><th>आर्थिक वर्ष / त्रैमासिक अवधि</th><td><strong>आ.व. ${esc(report.fiscalYear)}</strong> — ${esc(report.periodLabelNp || report.quarter)}</td></tr>
    <tr><th>शाखाको नाम</th><td><strong>${esc(report.branchName)}</strong> ${report.branchHeadName ? `(शाखा प्रमुख: ${esc(report.branchHeadName)})` : ''}</td></tr>
    <tr><th>बजेट तथा वित्तीय प्रगति</th><td>लक्ष्य बजेट: <strong>${formatNprNepali(report.allocatedBudgetNpr)}</strong> | यथार्थ खर्च: <strong>${formatNprNepali(report.expenditureNpr)}</strong> (${toNepaliDigits(report.financialProgressPercent)}%)</td></tr>
    <tr><th>भौतिक प्रगति तथा कार्यक्रम</th><td>भौतिक प्रगति: <strong>${toNepaliDigits(report.physicalProgressPercent)}%</strong> | सम्पन्न: ${toNepaliDigits(report.completedProgramsCount)} | सञ्चालनमा: ${toNepaliDigits(report.ongoingProgramsCount)} | प्रत्यक्ष लाभग्राही: ${toNepaliDigits(report.beneficiariesCount)} जना</td></tr>
    <tr><th>सम्पादित प्रमुख काम र कारबाही</th><td>${esc(report.majorActivitiesSummary || '—')}</td></tr>
    <tr><th>सेवा प्रवाहको विवरण</th><td>${esc(report.servicesDeliveredSummary || '—')}</td></tr>
    <tr><th>सार्वजनिक खरिद तथा ठेक्का/सम्झौता</th><td>${esc(report.procurementContractsSummary || '—')}</td></tr>
    <tr><th>प्रमुख निर्णय तथा कार्यविधि</th><td>${esc(report.decisionsAndPoliciesSummary || '—')}</td></tr>
    <tr><th>प्रमुख समस्या तथा चुनौतीहरू</th><td>${esc(report.challengesFaced || '—')}</td></tr>
    <tr><th>आगामी त्रैमासको कार्ययोजना</th><td>${esc(report.nextQuarterPlan || '—')}</td></tr>
  </table>
  <div class="sigs">
    <div><div class="sig-line">पेश गर्ने (शाखा प्रमुख)<br/>${esc(report.branchHeadName || report.submittedByName || '')}</div></div>
    <div><div class="sig-line">स्वीकृत गर्ने (प्रमुख प्रशासकीय अधिकृत)<br/>${esc(report.reviewedByName || '')}</div></div>
  </div>
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 350); };</script>
</body>
</html>`;
  const win = window.open('', '_blank', 'width=960,height=800');
  if (!win) {
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
