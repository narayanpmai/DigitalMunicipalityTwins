import type {
  BranchMonthlyReportItem,
  BranchQuarterlyReportItem,
  ImplementationStage,
  ProactiveDisclosureItem,
  ProgramProgressRow,
} from '../../api/actionPlans';
import { computeNepalSambat } from '../../components/common/CentralLetterhead';
import { adToBs, getNepalTodayBs } from '../../utils/nepaliCalendar';
import {
  IMPLEMENTATION_STAGE_META,
  UNIT_INDICATOR_FIELDS,
} from './components/BranchProgramProgressTable';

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

const resolveAssetUrl = (rawUrl?: string, fallbackPath: string = '/emblem-of-nepal.png'): string => {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const target = rawUrl && rawUrl.trim() ? rawUrl.trim() : fallbackPath;
  if (/^(https?:|data:|blob:)/i.test(target)) return target;
  if (!origin) return target;
  return `${origin}${target.startsWith('/') ? '' : '/'}${target}`;
};

export interface PrintLetterheadMeta {
  palikaName: string;
  palikaNameEn?: string;
  localGovType?: string;
  officeTitle?: string;
  location?: string;
  palikaProvince?: string;
  provinceCountry?: string;
  palikaAddress?: string;
  establishedYear?: string;
  slogan?: string;
  website?: string;
  email?: string;
  phone?: string;
  logoUrl?: string;
  emblemUrl?: string;
  primaryColor?: string;
}

const OFFICIAL_LETTERHEAD_CSS = `
  @page { size: A4 portrait; margin: 10mm 11mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body {
    font-family: 'Mukta', 'Noto Sans Devanagari', 'Kalimati', sans-serif;
    color: #0F172A;
    margin: 0;
    font-size: 9.4pt;
    line-height: 1.45;
    background: #FFFFFF;
  }
  .lh-wrapper { width: 100%; margin-bottom: 10px; }
  .lh-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }
  .lh-emblem { width: 76px; flex-shrink: 0; text-align: left; }
  .lh-emblem img { width: 74px; height: 74px; object-fit: contain; display: block; }
  .lh-center { flex: 1; text-align: center; line-height: 1.22; }
  .lh-gov { font-size: 9.2pt; font-weight: 800; }
  .lh-palika { font-size: 15.5pt; font-weight: 900; margin: 1px 0; }
  .lh-palika-en { font-size: 9pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 2px; }
  .lh-office { font-size: 12.2pt; font-weight: 800; }
  .lh-loc { font-size: 9.6pt; font-weight: 700; }
  .lh-logo { width: 76px; flex-shrink: 0; display: flex; justify-content: flex-end; }
  .lh-logo img {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    object-fit: contain;
    border: 1.5px solid rgba(220, 38, 38, 0.25);
    background: #FFFFFF;
  }
  .lh-sub-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-top: 6px;
    font-size: 8.8pt;
    font-weight: 700;
    line-height: 1.35;
  }
  .lh-sub-right { text-align: right; font-weight: 800; }
  .lh-divider { width: 100%; height: 1.8px; background: #0F172A; margin: 5px 0 4px; }
  .lh-date-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    font-size: 8.6pt;
    margin-bottom: 6px;
  }
  .lh-branch-left { font-weight: 800; color: #1E3A8A; }
  .lh-date-right { text-align: right; font-weight: 700; line-height: 1.3; }
  .lh-doc-banner {
    text-align: center;
    margin: 4px auto 8px;
  }
  .lh-ribbon {
    display: inline-block;
    background: #1E3A8A;
    color: #FFFFFF;
    padding: 4px 18px;
    border-radius: 999px;
    font-size: 9.4pt;
    font-weight: 800;
    letter-spacing: 0.3px;
  }
  .lh-footer {
    margin-top: 16px;
    padding-top: 6px;
    border-top: 1.5px solid #0F172A;
    text-align: center;
    page-break-inside: avoid;
  }
  .lh-slogan { font-size: 9.2pt; font-weight: 800; margin-bottom: 2px; }
  .lh-contact { font-size: 7.9pt; color: #334155; font-weight: 600; }
`;

function buildOfficialLetterheadHeaderHtml(
  meta: PrintLetterheadMeta,
  opts: {
    fiscalYear?: string;
    chalaniNo?: string;
    branchLabel?: string;
    dateBs?: string;
    documentTitle: string;
  }
): string {
  const color = meta.primaryColor || '#dc2626';
  const isPanchpokhari = (meta.palikaName || '').includes('पाँचपोखरी');
  const localGovType = meta.localGovType || 'स्थानीय सरकार';
  const palikaNameEn =
    meta.palikaNameEn ||
    (isPanchpokhari ? 'PANCHPOKHARI THANGPAL RURAL MUNICIPALITY' : '');
  const officeTitle =
    meta.officeTitle ||
    ((meta.palikaName || '').includes('नगरपालिका')
      ? 'नगर कार्यपालिकाको कार्यालय'
      : 'गाउँ कार्यपालिकाको कार्यालय');
  const location =
    meta.location ||
    meta.palikaAddress ||
    (isPanchpokhari ? 'थाङ्पालधाप, सिन्धुपाल्चोक' : '');
  const provinceCountry =
    meta.provinceCountry ||
    (meta.palikaProvince
      ? meta.palikaProvince.includes('नेपाल')
        ? meta.palikaProvince
        : `${meta.palikaProvince}, नेपाल`
      : isPanchpokhari
        ? 'बागमती प्रदेश, नेपाल'
        : 'नेपाल');
  const establishedYear = meta.establishedYear || (isPanchpokhari ? '२०७३' : '');

  const emblemSrc = resolveAssetUrl(meta.emblemUrl, '/emblem-of-nepal.png');
  const fallbackLogoPath = isPanchpokhari ? '/panchpokhari-logo.png' : '/emblem-of-nepal.png';
  const logoSrc = resolveAssetUrl(meta.logoUrl, fallbackLogoPath);
  const dateBs = toNepaliDigits(opts.dateBs || getNepalTodayBs());
  const nepalSambat = computeNepalSambat(opts.fiscalYear || dateBs);

  return `
    <div class="lh-wrapper">
      <div class="lh-top">
        <div class="lh-emblem">
          <img src="${esc(emblemSrc)}" alt="नेपालको निशाना छाप" onerror="this.src='https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Emblem_of_Nepal.svg/180px-Emblem_of_Nepal.svg.png'" />
        </div>
        <div class="lh-center" style="color:${esc(color)};">
          <div class="lh-gov">${esc(localGovType)}</div>
          <div class="lh-palika">${esc(meta.palikaName)}</div>
          ${palikaNameEn ? `<div class="lh-palika-en">${esc(palikaNameEn)}</div>` : ''}
          <div class="lh-office">${esc(officeTitle)}</div>
          ${location ? `<div class="lh-loc">${esc(location)}</div>` : ''}
        </div>
        <div class="lh-logo">
          <img src="${esc(logoSrc)}" alt="पालिका लोगो" onerror="this.src='${esc(emblemSrc)}'" />
        </div>
      </div>

      <div class="lh-sub-row">
        <div>
          <div>पत्र संख्या : <span>${esc(toNepaliDigits(opts.fiscalYear || '२०८३/०८४'))}</span></div>
          <div>चलानी नं. : <span>${esc(opts.chalaniNo || '................')}</span></div>
        </div>
        <div class="lh-sub-right">
          <div>${esc(provinceCountry)}</div>
          ${establishedYear ? `<div>स्थापना : ${esc(toNepaliDigits(establishedYear))}</div>` : ''}
        </div>
      </div>

      <div class="lh-divider"></div>

      <div class="lh-date-row">
        <div class="lh-branch-left">
          ${opts.branchLabel ? `इकाइ / शाखा : ${esc(opts.branchLabel)}` : ''}
        </div>
        <div class="lh-date-right">
          <div>मिति : ${esc(dateBs)}</div>
          <div style="font-size:8pt;color:#334155;">${esc(nepalSambat)}</div>
        </div>
      </div>

      <div class="lh-doc-banner">
        <div class="lh-ribbon">${esc(opts.documentTitle)}</div>
      </div>
    </div>
  `;
}

function buildOfficialLetterheadFooterHtml(meta: PrintLetterheadMeta): string {
  const color = meta.primaryColor || '#dc2626';
  const isPanchpokhari = (meta.palikaName || '').includes('पाँचपोखरी');
  const slogan =
    meta.slogan ||
    (isPanchpokhari ? '“शिक्षा, स्वास्थ्य, कृषि र पर्यटन: समृद्ध पाँचपोखरीको मूलधन”' : '');
  const website =
    (meta.website || (isPanchpokhari ? 'http://panchpokharithangpalmun.gov.np/' : ''))
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');
  const email =
    meta.email || (isPanchpokhari ? 'ito.panchpokharithangpalmun@gmail.com' : '');
  const phone = meta.phone || (isPanchpokhari ? '+9779851109808' : '');

  const contactParts: string[] = [];
  if (website) contactParts.push(`<span style="color:${esc(color)};font-weight:700;">Website:</span> ${esc(website)}`);
  if (email) contactParts.push(`<span style="color:${esc(color)};font-weight:700;">Email:</span> ${esc(email)}`);
  if (phone) contactParts.push(`<span style="color:${esc(color)};font-weight:700;">Tel:</span> ${esc(phone)}`);

  return `
    <div class="lh-footer">
      ${slogan ? `<div class="lh-slogan" style="color:${esc(color)};">${esc(slogan)}</div>` : ''}
      ${contactParts.length > 0 ? `<div class="lh-contact">${contactParts.join(' &nbsp;|&nbsp; ')}</div>` : ''}
    </div>
  `;
}

function buildSectorIndicatorsHtml(
  unitType: string | undefined,
  indicators: Record<string, number> | undefined
): string {
  if (!indicators || Object.keys(indicators).length === 0) return '';
  const cfg =
    (UNIT_INDICATOR_FIELDS as Record<string, (typeof UNIT_INDICATOR_FIELDS)['branch']>)[
      unitType || 'branch'
    ] || UNIT_INDICATOR_FIELDS.branch;
  const rows: string[] = [];
  const usedKeys = new Set<string>();

  for (const f of cfg.fields) {
    if (indicators[f.key] !== undefined) {
      usedKeys.add(f.key);
      rows.push(
        `<div class="ind-cell"><span class="ind-k">${esc(f.label)}</span><strong>${toNepaliDigits(indicators[f.key] || 0)}</strong></div>`
      );
    }
  }
  for (const [k, v] of Object.entries(indicators)) {
    if (!usedKeys.has(k) && v !== undefined) {
      rows.push(
        `<div class="ind-cell"><span class="ind-k">${esc(k)}</span><strong>${toNepaliDigits(v || 0)}</strong></div>`
      );
    }
  }
  if (rows.length === 0) return '';
  return `
    <h3>${esc(cfg.title)}</h3>
    <div class="ind-grid">${rows.join('')}</div>
  `;
}

function buildProgramUpdatesHtml(programUpdates: ProgramProgressRow[] | undefined): string {
  if (!Array.isArray(programUpdates) || programUpdates.length === 0) return '';
  const rowsHtml = programUpdates
    .map((p, idx) => {
      const stageKey = (p.implementationStage || 'not_started') as ImplementationStage;
      const stageMeta =
        IMPLEMENTATION_STAGE_META[stageKey] || IMPLEMENTATION_STAGE_META.not_started;
      return `
        <tr>
          <td class="c-center">${toNepaliDigits(idx + 1)}</td>
          <td>${esc(p.programTitle)}</td>
          <td class="c-center">${esc(stageMeta.label)}</td>
          <td class="c-right">${formatNprNepali(p.annualBudgetNpr || 0)}</td>
          <td class="c-right">${formatNprNepali(p.expenditureNpr || 0)}</td>
          <td class="c-center">${toNepaliDigits(p.physicalProgressPercent || 0)}%</td>
        </tr>
      `;
    })
    .join('');

  return `
    <h3>कार्यान्वयन भएका वार्षिक कार्ययोजना कार्यक्रमहरूको अवस्था (${toNepaliDigits(programUpdates.length)} कार्यक्रम)</h3>
    <table>
      <thead>
        <tr>
          <th style="width:28px;">क्र.सं.</th>
          <th>कार्यक्रम / आयोजनाको नाम</th>
          <th style="width:110px;">कार्यान्वयन चरण</th>
          <th style="width:85px;">वार्षिक बजेट</th>
          <th style="width:85px;">यथार्थ खर्च</th>
          <th style="width:58px;">प्रगति %</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
}

function openPrintDocument(html: string, width = 1000, height = 840): void {
  const win = window.open('', '_blank', `width=${width},height=${height}`);
  if (!win) {
    window.print();
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function printProactiveDisclosurePdf(
  disclosure: ProactiveDisclosureItem,
  meta: PrintLetterheadMeta
): void {
  const fin = disclosure.financialSummary || {};
  const gov = disclosure.serviceGovernance || {};
  const branches = disclosure.branchReports || [];
  const items = disclosure.disclosureItems || [];
  const printDate = disclosure.publishedDateBs || getNepalTodayBs();
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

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

  const headerHtml = buildOfficialLetterheadHeaderHtml(meta, {
    fiscalYear: disclosure.fiscalYear,
    branchLabel: 'सूचना अधिकारी / प्रशासन शाखा',
    dateBs: printDate,
    documentTitle: 'स्वतः प्रकाशन (Proactive Disclosure) — सूचनाको हकसम्बन्धी ऐन, २०६४ (दफा ५)',
  });
  const footerHtml = buildOfficialLetterheadFooterHtml(meta);

  const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  ${origin ? `<base href="${esc(origin)}/" />` : ''}
  <title>${esc(disclosure.title)} — ${esc(meta.palikaName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;700;800&family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    ${OFFICIAL_LETTERHEAD_CSS}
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
      font-size: 10pt;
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
  ${headerHtml}

  <div class="meta-bar">
    <span><strong>आर्थिक वर्ष:</strong> ${esc(toNepaliDigits(disclosure.fiscalYear))}</span>
    <span><strong>त्रैमासिक अवधि:</strong> ${esc(disclosure.periodLabelNp || disclosure.quarter)}</span>
    <span><strong>प्रकाशन मिति (वि.सं.):</strong> ${esc(toNepaliDigits(printDate))}</span>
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
      ${disclosure.informationOfficerPhone ? `<div>फोन: ${esc(toNepaliDigits(disclosure.informationOfficerPhone))}</div>` : ''}
      ${disclosure.informationOfficerEmail ? `<div>इमेल: ${esc(disclosure.informationOfficerEmail)}</div>` : ''}
    </div>
    <div class="sig-card">
      <div><strong>स्वीकृत गर्ने (कार्यालय प्रमुख)</strong></div>
      <div class="sig-line">${esc(disclosure.caoName || 'प्रमुख प्रशासकीय अधिकृत')}</div>
      <div>प्रमुख प्रशासकीय अधिकृत</div>
      <div>${esc(meta.palikaName)}</div>
    </div>
  </div>

  ${footerHtml}
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 400); };</script>
</body>
</html>`;

  openPrintDocument(html, 1024, 840);
}

export function printBranchQuarterlyReportPdf(
  report: BranchQuarterlyReportItem,
  meta: PrintLetterheadMeta
): void {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const submittedBs = report.submittedAt
    ? adToBs(report.submittedAt.split('T')[0]) || getNepalTodayBs()
    : getNepalTodayBs();
  const headerHtml = buildOfficialLetterheadHeaderHtml(meta, {
    fiscalYear: report.fiscalYear,
    branchLabel: report.branchName,
    dateBs: submittedBs,
    documentTitle: `शाखागत त्रैमासिक प्रगति प्रतिवेदन (${report.quarter}) — आ.व. ${toNepaliDigits(report.fiscalYear)}`,
  });
  const footerHtml = buildOfficialLetterheadFooterHtml(meta);
  const indicatorsHtml = buildSectorIndicatorsHtml(report.unitType, report.unitIndicators);
  const programsHtml = buildProgramUpdatesHtml(report.programUpdates);

  const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  ${origin ? `<base href="${esc(origin)}/" />` : ''}
  <title>त्रैमासिक प्रगति प्रतिवेदन — ${esc(report.branchName)} (${esc(report.quarter)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;700;800&family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    ${OFFICIAL_LETTERHEAD_CSS}
    h3 { font-size: 9.8pt; color: #0F4C81; border-bottom: 1px solid #CBD5E1; padding-bottom: 2px; margin: 11px 0 6px; }
    table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; }
    th, td { border: 1px solid #94A3B8; padding: 5.5px 7.5px; vertical-align: top; font-size: 8.8pt; }
    th { background: #F1F5F9; text-align: left; width: 27%; font-weight: 700; color: #0F172A; }
    thead th { background: #0F4C81; color: #FFFFFF; text-align: center; width: auto; }
    .c-center { text-align: center; }
    .c-right { text-align: right; }
    .ind-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 10px; }
    .ind-cell { border: 1px solid #CBD5E1; border-radius: 5px; padding: 5px 8px; background: #F8FAFC; display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 8.3pt; }
    .ind-k { color: #334155; font-weight: 600; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 26px; text-align: center; page-break-inside: avoid; }
    .sig-line { border-top: 1px dotted #1E293B; margin-top: 34px; padding-top: 4px; font-weight: 700; font-size: 8.6pt; }
  </style>
</head>
<body>
  ${headerHtml}

  <table>
    <tr><th>आर्थिक वर्ष / त्रैमासिक अवधि</th><td><strong>आ.व. ${esc(toNepaliDigits(report.fiscalYear))}</strong> — ${esc(report.periodLabelNp || report.quarter)}</td></tr>
    <tr><th>शाखा / वडा / संस्था</th><td><strong>${esc(report.branchName)}</strong> ${report.branchHeadName ? `(प्रमुख: ${esc(report.branchHeadName)})` : ''}</td></tr>
    <tr><th>बजेट तथा वित्तीय प्रगति</th><td>लक्ष्य बजेट: <strong>${formatNprNepali(report.allocatedBudgetNpr)}</strong> | यथार्थ खर्च: <strong>${formatNprNepali(report.expenditureNpr)}</strong> (${toNepaliDigits(report.financialProgressPercent)}%)</td></tr>
    <tr><th>भौतिक प्रगति तथा कार्यक्रम</th><td>भौतिक प्रगति: <strong>${toNepaliDigits(report.physicalProgressPercent)}%</strong> | सम्पन्न: ${toNepaliDigits(report.completedProgramsCount)} | सञ्चालनमा: ${toNepaliDigits(report.ongoingProgramsCount)} | प्रत्यक्ष लाभग्राही: ${toNepaliDigits(report.beneficiariesCount)} जना</td></tr>
    <tr><th>सम्पादित प्रमुख काम र कारबाही</th><td>${esc(report.majorActivitiesSummary || '—')}</td></tr>
    <tr><th>सेवा प्रवाहको विवरण</th><td>${esc(report.servicesDeliveredSummary || '—')}</td></tr>
    <tr><th>सार्वजनिक खरिद तथा ठेक्का/सम्झौता</th><td>${esc(report.procurementContractsSummary || '—')}</td></tr>
    <tr><th>प्रमुख निर्णय तथा कार्यविधि</th><td>${esc(report.decisionsAndPoliciesSummary || '—')}</td></tr>
    <tr><th>प्रमुख समस्या तथा चुनौतीहरू</th><td>${esc(report.challengesFaced || '—')}</td></tr>
    <tr><th>आगामी त्रैमासको कार्ययोजना</th><td>${esc(report.nextQuarterPlan || '—')}</td></tr>
  </table>

  ${indicatorsHtml}
  ${programsHtml}

  <div class="sigs">
    <div><div class="sig-line">पेश गर्ने (शाखा / कार्यालय प्रमुख)<br/>${esc(report.branchHeadName || report.submittedByName || '')}</div></div>
    <div><div class="sig-line">स्वीकृत गर्ने (प्रमुख प्रशासकीय अधिकृत)<br/>${esc(report.reviewedByName || '')}</div></div>
  </div>

  ${footerHtml}
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 400); };</script>
</body>
</html>`;

  openPrintDocument(html, 960, 820);
}

export function printBranchMonthlyReportPdf(
  report: BranchMonthlyReportItem,
  meta: PrintLetterheadMeta
): void {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const submittedBs = report.submittedAt
    ? adToBs(report.submittedAt.split('T')[0]) || getNepalTodayBs()
    : getNepalTodayBs();
  const headerHtml = buildOfficialLetterheadHeaderHtml(meta, {
    fiscalYear: report.fiscalYear,
    branchLabel: report.branchName,
    dateBs: submittedBs,
    documentTitle: `शाखागत मासिक प्रगति प्रतिवेदन (${report.monthNepali} • ${report.quarter}) — आ.व. ${toNepaliDigits(report.fiscalYear)}`,
  });
  const footerHtml = buildOfficialLetterheadFooterHtml(meta);
  const indicatorsHtml = buildSectorIndicatorsHtml(report.unitType, report.unitIndicators);
  const programsHtml = buildProgramUpdatesHtml(report.programUpdates);

  const html = `<!DOCTYPE html>
<html lang="ne">
<head>
  <meta charset="utf-8" />
  ${origin ? `<base href="${esc(origin)}/" />` : ''}
  <title>मासिक प्रगति प्रतिवेदन — ${esc(report.branchName)} (${esc(report.monthNepali)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;700;800&family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    ${OFFICIAL_LETTERHEAD_CSS}
    h3 { font-size: 9.8pt; color: #0F4C81; border-bottom: 1px solid #CBD5E1; padding-bottom: 2px; margin: 11px 0 6px; }
    table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; }
    th, td { border: 1px solid #94A3B8; padding: 5.5px 7.5px; vertical-align: top; font-size: 8.8pt; }
    th { background: #F1F5F9; text-align: left; width: 27%; font-weight: 700; color: #0F172A; }
    thead th { background: #0F4C81; color: #FFFFFF; text-align: center; width: auto; }
    .c-center { text-align: center; }
    .c-right { text-align: right; }
    .ind-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 10px; }
    .ind-cell { border: 1px solid #CBD5E1; border-radius: 5px; padding: 5px 8px; background: #F8FAFC; display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 8.3pt; }
    .ind-k { color: #334155; font-weight: 600; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 26px; text-align: center; page-break-inside: avoid; }
    .sig-line { border-top: 1px dotted #1E293B; margin-top: 34px; padding-top: 4px; font-weight: 700; font-size: 8.6pt; }
  </style>
</head>
<body>
  ${headerHtml}

  <table>
    <tr><th>आर्थिक वर्ष / महिना (त्रैमास)</th><td><strong>आ.व. ${esc(toNepaliDigits(report.fiscalYear))}</strong> — ${esc(report.monthNepali)} (${esc(report.quarter)})</td></tr>
    <tr><th>शाखा / वडा / संस्था</th><td><strong>${esc(report.branchName)}</strong></td></tr>
    <tr><th>वित्तीय खर्च प्रगति</th><td>मासिक खर्च: <strong>${formatNprNepali(report.monthlyExpenditureNpr)}</strong> | संचित खर्च: <strong>${formatNprNepali(report.cumulativeExpenditureNpr)}</strong></td></tr>
    <tr><th>भौतिक प्रगति</th><td>भौतिक प्रगति: <strong>${toNepaliDigits(report.physicalProgressPercent)}%</strong> (${toNepaliDigits(report.physicalAchievedQty)} उपलब्धि)</td></tr>
    <tr><th>७-दिने SLA र समीक्षा अवस्था</th><td>${report.isOnTime ? 'समयमै पेश (७ दिनभित्र)' : report.isOnTime === false ? 'म्याद नाघेको' : 'मस्यौदा'} • स्थिति: <strong>${report.caoReviewStatus === 'approved' ? 'CAO स्वीकृत' : report.caoReviewStatus === 'submitted' ? 'CAO समीक्षामा' : report.caoReviewStatus === 'revision_requested' ? 'सुधारका लागि फिर्ता' : 'ड्राफ्ट'}</strong></td></tr>
    <tr><th>सम्पादित प्रमुख कार्य र आगामी योजना</th><td>${esc(report.nextMonthPlan || '—')}</td></tr>
    <tr><th>समस्या तथा अवरोधहरू</th><td>${esc(report.challengesFaced || '—')}</td></tr>
    <tr><th>समाधानका उपाय / सुधार कार्य</th><td>${esc(report.correctiveActions || '—')}</td></tr>
    ${report.caoRemarks ? `<tr><th>CAO समीक्षा टिप्पणी</th><td>${esc(report.caoRemarks)}</td></tr>` : ''}
  </table>

  ${indicatorsHtml}
  ${programsHtml}

  <div class="sigs">
    <div><div class="sig-line">पेश गर्ने (शाखा / कार्यालय प्रमुख)<br/>${esc(report.submittedByName || '')}</div></div>
    <div><div class="sig-line">स्वीकृत गर्ने (प्रमुख प्रशासकीय अधिकृत)<br/>${esc(report.caoRemarks ? 'समीक्षा सम्पन्न' : '')}</div></div>
  </div>

  ${footerHtml}
  <script>window.onload = function() { setTimeout(function() { window.print(); }, 400); };</script>
</body>
</html>`;

  openPrintDocument(html, 960, 820);
}
