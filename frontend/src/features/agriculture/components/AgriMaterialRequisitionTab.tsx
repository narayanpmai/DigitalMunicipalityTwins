import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus, Search, Printer, CheckCircle2, XCircle, PackageCheck, Trash2,
  Sprout, Stethoscope, FileText, X, Loader2
} from 'lucide-react';
import {
  agricultureApi,
  AgriMaterialRequisitionItem,
  AgriRequisitionLineItem,
  AgriRequisitionSummary,
} from '../../../api/agriculture';
import { useFiscalYear } from '../../../context/FiscalYearContext';
import { useTenantWards } from '../../../hooks/useTenantWards';
import { useLetterheadConfig, computeNepalSambat } from '../../../components/common/CentralLetterhead';
import { toNepaliDigits, adToBs } from '../../../utils/nepaliCalendar';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import toast from 'react-hot-toast';

interface AgriMaterialRequisitionTabProps {
  onRefreshParent?: () => void;
}

const AGRI_PRESETS: Array<{ label: string; category: string; item: AgriRequisitionLineItem }> = [
  {
    label: 'उन्नत बीउ (आलु/मकै/धान)',
    category: 'बीउबिजन / कृषि सामग्री',
    item: { itemName: 'उन्नत बीउबिजन (प्रमाणित)', unit: 'के.जी.', requestedQty: 25, approvedQty: 25, unitRateNpr: 140, subsidyPercent: 50, batchNo: '' },
  },
  {
    label: 'प्लास्टिक टनेल (१२० GSM)',
    category: 'प्लास्टिक टनेल / सिंचाइ',
    item: { itemName: 'युभी स्टेबिलाइज्ड प्लास्टिक टनेल (६x१२ मि.)', unit: 'थान', requestedQty: 1, approvedQty: 1, unitRateNpr: 14500, subsidyPercent: 50, batchNo: '' },
  },
  {
    label: 'स्प्रेयर (१६ लि.)',
    category: 'कृषि औजार / मेसिनरी',
    item: { itemName: 'ब्याट्री/हाते स्प्रेयर (१६ लिटर)', unit: 'थान', requestedQty: 1, approvedQty: 1, unitRateNpr: 3800, subsidyPercent: 50, batchNo: '' },
  },
  {
    label: 'कृषि चुन / सूक्ष्म पोषक तत्व',
    category: 'मलखाद / सूक्ष्म पोषक',
    item: { itemName: 'कृषि चुन / बोरोन / जिङ्क प्याक', unit: 'के.जी.', requestedQty: 50, approvedQty: 50, unitRateNpr: 28, subsidyPercent: 75, batchNo: '' },
  },
];

const VET_PRESETS: Array<{ label: string; category: string; item: AgriRequisitionLineItem }> = [
  {
    label: 'जुका/माटे औषधि (Albendazole)',
    category: 'पशु औषधि / जुका-माटे',
    item: { itemName: 'अल्बेन्डाजोल बोलस (जुका/माटे)', unit: 'बोलस/पत्ता', requestedQty: 20, approvedQty: 20, unitRateNpr: 25, subsidyPercent: 100, batchNo: '' },
  },
  {
    label: 'खोरेत / पी.पी.आर. खोप (Vaccine)',
    category: 'भ्याक्सिन / खोप',
    item: { itemName: 'पी.पी.आर. / खोरेत खोप भायल', unit: 'डोज', requestedQty: 25, approvedQty: 25, unitRateNpr: 15, subsidyPercent: 100, batchNo: '' },
  },
  {
    label: 'मिनरल मिक्सचर / भिटामिन',
    category: 'मिनरल / भिटामिन / टनिक',
    item: { itemName: 'पशु मिनरल मिक्सचर (Mineral Mixture)', unit: 'के.जी.', requestedQty: 5, approvedQty: 5, unitRateNpr: 280, subsidyPercent: 80, batchNo: '' },
  },
  {
    label: 'घाउ/संक्रमण एन्टिबायोटिक र मलम',
    category: 'पशु औषधि / जुका-माटे',
    item: { itemName: 'हिमेक्स/बिटाडिन मलम एवं एन्टिबायोटिक सेट', unit: 'सेट', requestedQty: 2, approvedQty: 2, unitRateNpr: 420, subsidyPercent: 100, batchNo: '' },
  },
];

const EMPTY_SUMMARY: AgriRequisitionSummary = {
  totalRequests: 0,
  pendingCount: 0,
  approvedCount: 0,
  distributedCount: 0,
  rejectedCount: 0,
  agriCount: 0,
  vetCount: 0,
  totalEstimatedValueNpr: 0,
  totalSubsidyNpr: 0,
};

function getTodayBsString(): string {
  try {
    const today = new Date().toISOString().split('T')[0];
    const bs = adToBs(today);
    return bs ? toNepaliDigits(bs.replace(/-/g, '/')) : '';
  } catch {
    return '';
  }
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const AgriMaterialRequisitionTab: React.FC<AgriMaterialRequisitionTabProps> = ({ onRefreshParent }) => {
  const { activeFiscalYear } = useFiscalYear();
  const { wardNumbers } = useTenantWards();
  const lh = useLetterheadConfig();
  const { confirm, confirmModal } = useConfirm();

  const [items, setItems] = useState<AgriMaterialRequisitionItem[]>([]);
  const [summary, setSummary] = useState<AgriRequisitionSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState<boolean>(true);

  const [branchFilter, setBranchFilter] = useState<'all' | 'agriculture' | 'livestock'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [wardFilter, setWardFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);

  const [branchType, setBranchType] = useState<'agriculture' | 'livestock'>('agriculture');
  const [applicantType, setApplicantType] = useState<string>('किसान');
  const [applicantName, setApplicantName] = useState<string>('');
  const [farmerId, setFarmerId] = useState<string>('');
  const [citizenshipNo, setCitizenshipNo] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [wardNumber, setWardNumber] = useState<number>(wardNumbers[0] || 1);
  const [toleVillage, setToleVillage] = useState<string>('');
  const [itemCategory, setItemCategory] = useState<string>('बीउबिजन / कृषि सामग्री');
  const [purpose, setPurpose] = useState<string>('');
  const [requestDateBs, setRequestDateBs] = useState<string>(() => getTodayBsString());
  const [initialStatus, setInitialStatus] = useState<'अनुरोध पेश' | 'वितरित'>('अनुरोध पेश');
  const [lineItems, setLineItems] = useState<AgriRequisitionLineItem[]>([
    { itemName: '', unit: 'के.जी.', requestedQty: 1, approvedQty: 1, unitRateNpr: 0, subsidyPercent: 50, batchNo: '' },
  ]);

  const fetchRequisitions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await agricultureApi.getRequisitions({
        branchType,
        status: statusFilter,
        ward: wardFilter,
        search: searchTerm || undefined,
      });
      setItems(res?.items || []);
      setSummary(res?.summary || EMPTY_SUMMARY);
    } catch (err) {
      console.error('Failed to fetch requisitions:', err);
      toast.error('सामग्री तथा औषधि माग विवरण लोड गर्न समस्या भयो।');
    } finally {
      setLoading(false);
    }
  }, [branchType, statusFilter, wardFilter, searchTerm]);

  useEffect(() => {
    fetchRequisitions();
  }, [fetchRequisitions]);

  const openCreateModal = (defaultBranch: 'agriculture' | 'livestock' = 'agriculture') => {
    setBranchType(defaultBranch);
    setApplicantType('किसान');
    setApplicantName('');
    setFarmerId('');
    setCitizenshipNo('');
    setContactPhone('');
    setWardNumber(wardNumbers[0] || 1);
    setToleVillage('');
    setItemCategory(defaultBranch === 'livestock' ? 'पशु औषधि / जुका-माटे' : 'बीउबिजन / कृषि सामग्री');
    setPurpose('');
    setRequestDateBs(getTodayBsString());
    setInitialStatus('अनुरोध पेश');
    setLineItems([
      {
        itemName: '',
        unit: defaultBranch === 'livestock' ? 'डोज / थान' : 'के.जी.',
        requestedQty: 1,
        approvedQty: 1,
        unitRateNpr: 0,
        subsidyPercent: defaultBranch === 'livestock' ? 100 : 50,
        batchNo: '',
      },
    ]);
    setIsModalOpen(true);
  };

  const handleApplyPreset = (preset: { category: string; item: AgriRequisitionLineItem }) => {
    setItemCategory(preset.category);
    setLineItems((prev) => {
      const nonEmpty = prev.filter((r) => r.itemName.trim() !== '');
      return [...nonEmpty, { ...preset.item }];
    });
  };

  const updateLineItem = (idx: number, field: keyof AgriRequisitionLineItem, value: string | number) => {
    setLineItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const updated = { ...row, [field]: value };
        if (field === 'requestedQty') {
          updated.approvedQty = Number(value) || 0;
        }
        return updated;
      })
    );
  };

  const addLineItemRow = () => {
    setLineItems((prev) => [
      ...prev,
      {
        itemName: '',
        unit: branchType === 'livestock' ? 'थान / डोज' : 'के.जी.',
        requestedQty: 1,
        approvedQty: 1,
        unitRateNpr: 0,
        subsidyPercent: branchType === 'livestock' ? 100 : 50,
        batchNo: '',
      },
    ]);
  };

  const removeLineItemRow = (idx: number) => {
    setLineItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const formTotals = useMemo(() => {
    let gross = 0;
    let subsidy = 0;
    lineItems.forEach((it) => {
      const qty = Number(it.requestedQty) || 0;
      const rate = Number(it.unitRateNpr) || 0;
      const subPct = Math.min(100, Math.max(0, Number(it.subsidyPercent) || 0));
      const lineAmt = qty * rate;
      gross += lineAmt;
      subsidy += lineAmt * (subPct / 100);
    });
    return {
      gross: Math.round(gross),
      subsidy: Math.round(subsidy),
      payable: Math.max(0, Math.round(gross - subsidy)),
    };
  }, [lineItems]);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = lineItems.filter((it) => it.itemName.trim() !== '' && Number(it.requestedQty) > 0);
    if (!applicantName.trim()) {
      toast.error('कृपया निवेदक / कृषक वा समूहको नाम भर्नुहोस्।');
      return;
    }
    if (validItems.length === 0) {
      toast.error('कृपया कम्तिमा एक सामग्री वा औषधिको नाम र परिमाण भर्नुहोस्।');
      return;
    }

    setIsSaving(true);
    try {
      await agricultureApi.createRequisition({
        branchType,
        applicantType,
        applicantName: applicantName.trim(),
        farmerId: farmerId.trim() || undefined,
        citizenshipNo: citizenshipNo.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        wardNumber,
        toleVillage: toleVillage.trim() || undefined,
        fiscalYear: activeFiscalYear,
        itemCategory,
        items: validItems,
        purpose: purpose.trim() || undefined,
        requestDateBs: requestDateBs || getTodayBsString(),
        status: initialStatus,
      });
      toast.success('सामग्री / औषधि माग फारम सफलतापूर्वक सुरक्षित भयो।');
      setIsModalOpen(false);
      await fetchRequisitions();
      onRefreshParent?.();
    } catch (err: any) {
      console.error('Failed to save requisition:', err);
      toast.error(err?.response?.data?.detail || 'माग फारम सुरक्षित गर्न असफल भयो।');
    } finally {
      setIsSaving(false);
    }
  };

  const handleWorkflowUpdate = async (req: AgriMaterialRequisitionItem, newStatus: 'स्वीकृत' | 'वितरित' | 'अस्वीकृत') => {
    setBusyRowId(req.id);
    try {
      await agricultureApi.updateRequisitionWorkflow(req.id, {
        status: newStatus,
        distributedDateBs: newStatus === 'वितरित' ? getTodayBsString() : undefined,
      });
      toast.success(`अनुरोध (${req.requisitionNo}) "${newStatus}" अवस्था मा अद्यावधिक भयो।`);
      await fetchRequisitions();
      onRefreshParent?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'अवस्था अद्यावधिक गर्न समस्या भयो।');
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDelete = async (req: AgriMaterialRequisitionItem) => {
    const ok = await confirm({
      title: 'माग अभिलेख हटाउने पुष्टि',
      message: `के तपाईं माग नं. ${req.requisitionNo} (${req.applicantName}) हटाउन निश्चित हुनुहुन्छ?`,
      confirmText: 'हटाउनुहोस्',
      tone: 'danger',
    });
    if (!ok) return;
    setBusyRowId(req.id);
    try {
      await agricultureApi.deleteRequisition(req.id);
      toast.success('माग अभिलेख हटाइयो।');
      await fetchRequisitions();
      onRefreshParent?.();
    } catch {
      toast.error('हटाउन असफल भयो।');
    } finally {
      setBusyRowId(null);
    }
  };

  const printRequisitionVoucher = (req: AgriMaterialRequisitionItem) => {
    const win = window.open('', '_blank', 'width=960,height=780');
    if (!win) {
      toast.error('पप-अप विन्डो रोकियो। कृपया प्रिन्टको लागि Pop-up अनुमति दिनुहोस्।');
      return;
    }

    const origin = window.location.origin;
    const emblemUrl = lh.emblemUrl?.startsWith('http') ? lh.emblemUrl : `${origin}${lh.emblemUrl || '/emblem-of-nepal.png'}`;
    const logoUrl = lh.logoUrl?.startsWith('http') ? lh.logoUrl : `${origin}${lh.logoUrl || '/emblem-of-nepal.png'}`;
    const branchLabel = req.branchType === 'livestock' ? 'पशु सेवा शाखा' : 'कृषि विकास शाखा';
    const docHeading = req.branchType === 'livestock'
      ? 'पशु औषधि, खोप तथा सामग्री माग / वितरण फारम (म.ले.प. ढाँचा)'
      : 'कृषि सामग्री, बीउबिजन तथा औजार माग / वितरण फारम (म.ले.प. ढाँचा)';
    const nepalSambat = computeNepalSambat(req.fiscalYear || activeFiscalYear);

    const rowsHtml = (req.items || []).map((it, idx) => {
      const appQty = it.approvedQty !== undefined ? Number(it.approvedQty) : Number(it.requestedQty);
      const rate = Number(it.unitRateNpr || 0);
      const subPct = Number(it.subsidyPercent || 0);
      const gross = appQty * rate;
      const subAmt = gross * (subPct / 100);
      const payable = Math.max(0, gross - subAmt);
      return `
        <tr>
          <td style="text-align:center;">${toNepaliDigits(idx + 1)}</td>
          <td><strong>${escapeHtml(it.itemName)}</strong>${it.batchNo ? `<div style="font-size:10px;color:#475569;">ब्याच नं.: ${escapeHtml(it.batchNo)}</div>` : ''}</td>
          <td style="text-align:center;">${escapeHtml(it.unit)}</td>
          <td style="text-align:right;">${toNepaliDigits(it.requestedQty)}</td>
          <td style="text-align:right;font-weight:700;">${toNepaliDigits(appQty)}</td>
          <td style="text-align:right;">रु. ${toNepaliDigits(rate.toLocaleString())}</td>
          <td style="text-align:right;">${toNepaliDigits(subPct)}%</td>
          <td style="text-align:right;">रु. ${toNepaliDigits(Math.round(subAmt).toLocaleString())}</td>
          <td style="text-align:right;font-weight:700;">रु. ${toNepaliDigits(Math.round(payable).toLocaleString())}</td>
        </tr>
      `;
    }).join('');

    win.document.write(`
      <!doctype html>
      <html lang="ne">
      <head>
        <meta charset="utf-8" />
        <title>माग तथा वितरण फारम — ${escapeHtml(req.requisitionNo)}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm 14mm; }
          body { font-family: 'Mukta', 'Kalimati', 'Noto Sans Devanagari', Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; font-size: 13px; line-height: 1.5; }
          .gov-letterhead { border-bottom: 3px double #dc2626; padding-bottom: 10px; margin-bottom: 14px; }
          .lh-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
          .lh-logo { width: 72px; height: 72px; object-fit: contain; }
          .lh-center { flex: 1; text-align: center; }
          .lh-center .gov { font-size: 12px; color: #dc2626; font-weight: 700; }
          .lh-center .palika { font-size: 22px; color: #003893; font-weight: 800; margin: 2px 0; }
          .lh-center .office { font-size: 14px; color: #1e293b; font-weight: 700; }
          .lh-center .addr { font-size: 12px; color: #475569; }
          .lh-center .branch { display: inline-block; margin-top: 4px; background: #003893; color: #fff; padding: 2px 12px; border-radius: 3px; font-size: 12px; font-weight: 700; }
          .meta-row { display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; margin-top: 8px; color: #334155; }
          .doc-title { text-align: center; font-size: 15px; font-weight: 800; color: #003893; text-decoration: underline; margin: 10px 0 14px; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px 14px; margin-bottom: 14px; font-size: 12.5px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12px; }
          th, td { border: 1px solid #64748b; padding: 6px 8px; }
          th { background: #e2e8f0; color: #0f172a; font-weight: 700; text-align: center; }
          .totals-row td { background: #f1f5f9; font-weight: 700; }
          .purpose-box { border: 1px solid #cbd5e1; padding: 8px 12px; min-height: 40px; margin-bottom: 24px; font-size: 12.5px; }
          .sign-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 36px; text-align: center; font-size: 12px; }
          .sign-line { border-top: 1px dashed #334155; padding-top: 6px; margin-top: 34px; font-weight: 700; }
          .footer-note { margin-top: 22px; border-top: 1px solid #cbd5e1; padding-top: 6px; font-size: 11px; color: #475569; text-align: center; }
        </style>
      </head>
      <body>
        <div class="gov-letterhead">
          <div class="lh-top">
            <img src="${emblemUrl}" alt="Nepal Emblem" class="lh-logo" onerror="this.style.display='none'" />
            <div class="lh-center">
              <div class="gov">${escapeHtml(lh.provinceCountry || 'नेपाल सरकार')}</div>
              <div class="palika">${escapeHtml(lh.palikaName)}</div>
              <div class="office">${escapeHtml(lh.officeTitle)}</div>
              <div class="addr">${escapeHtml(lh.location || '')}</div>
              <div class="branch">${escapeHtml(branchLabel)}</div>
            </div>
            <img src="${logoUrl}" alt="Palika Logo" class="lh-logo" onerror="this.style.display='none'" />
          </div>
          <div class="meta-row">
            <div>पत्र संख्या / आ.व.: ${escapeHtml(req.fiscalYear || activeFiscalYear)}<br/>माग नं.: ${escapeHtml(req.requisitionNo)}</div>
            <div style="text-align:right;">मिति (वि.सं.): ${escapeHtml(req.requestDateBs || getTodayBsString())}<br/>(${escapeHtml(nepalSambat)})</div>
          </div>
        </div>

        <div class="doc-title">${escapeHtml(docHeading)}</div>

        <div class="info-grid">
          <div><strong>निवेदक / समूहको नाम:</strong> ${escapeHtml(req.applicantName)}</div>
          <div><strong>किसान/संस्थाको किसिम:</strong> ${escapeHtml(req.applicantType)}</div>
          <div><strong>वडा नं. / टोल:</strong> वडा नं. ${toNepaliDigits(req.wardNumber)}${req.toleVillage ? `, ${escapeHtml(req.toleVillage)}` : ''}</div>
          <div><strong>सम्पर्क नं.:</strong> ${escapeHtml(toNepaliDigits(req.contactPhone || '-'))}</div>
          <div><strong>किसान परिचय / नागरिकता नं.:</strong> ${escapeHtml(toNepaliDigits(req.farmerId || req.citizenshipNo || '-'))}</div>
          <div><strong>हालको अवस्था:</strong> ${escapeHtml(req.status)}${req.distributedDateBs ? ` (वितरण मिति: ${escapeHtml(req.distributedDateBs)})` : ''}</div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width:36px;">क्र.सं.</th>
              <th>माग गरिएको सामग्री / औषधिको विवरण</th>
              <th>एकाइ</th>
              <th>माग परिमाण</th>
              <th>स्वीकृत परिमाण</th>
              <th>इकाइ दर</th>
              <th>अनुदान %</th>
              <th>अनुदान रकम</th>
              <th>कृषकले तिर्ने रकम</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            <tr class="totals-row">
              <td colspan="7" style="text-align:right;">कुल अनुमानित मूल्य: रु. ${toNepaliDigits(Math.round(req.totalEstimatedValueNpr).toLocaleString())}</td>
              <td style="text-align:right;">कुल अनुदान: रु. ${toNepaliDigits(Math.round(req.totalSubsidyNpr).toLocaleString())}</td>
              <td style="text-align:right;">जम्मा रु. ${toNepaliDigits(Math.round(req.netFarmerPayableNpr).toLocaleString())}</td>
            </tr>
          </tbody>
        </table>

        <div class="purpose-box">
          <strong>मागको प्रयोजन तथा कैफियत:</strong> ${escapeHtml(req.purpose || 'कृषि तथा पशुपालन प्रवर्द्धन कार्यका लागि।')}${req.remarks ? `<br/><em>टिप्पणी: ${escapeHtml(req.remarks)}</em>` : ''}
        </div>

        <div class="sign-grid">
          <div>
            <div class="sign-line">माग गर्ने / सामग्री बुझिलिने</div>
            <div>नाम: ${escapeHtml(req.applicantName)}</div>
            <div>दस्तखत / मिति: ......................</div>
          </div>
          <div>
            <div class="sign-line">सिफारिस / वितरण गर्ने</div>
            <div>नाम: ${escapeHtml(req.distributedBy || req.createdBy || branchLabel)}</div>
            <div>दस्तखत / मिति: ......................</div>
          </div>
          <div>
            <div class="sign-line">स्वीकृत गर्ने (शाखा प्रमुख / अधिकृत)</div>
            <div>नाम: ${escapeHtml(req.approvedBy || '..................................')}</div>
            <div>दस्तखत / कार्यालय छाप</div>
          </div>
        </div>

        <div class="footer-note">
          ${escapeHtml(lh.slogan || '')} ${lh.phone ? ` • फोन: ${escapeHtml(lh.phone)}` : ''} ${lh.email ? ` • इमेल: ${escapeHtml(lh.email)}` : ''}
        </div>
        <script>window.onload = function(){ window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  const statusChipClass = (st: string) => {
    switch (st) {
      case 'वितरित':
        return 'agri-gov-chip agri-gov-chip-green';
      case 'स्वीकृत':
        return 'agri-gov-chip agri-gov-chip-blue';
      case 'अस्वीकृत':
        return 'agri-gov-chip agri-gov-chip-red';
      default:
        return 'agri-gov-chip agri-gov-chip-amber';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Panel Header with + New Buttons Inside Tab */}
      <div className="agri-gov-panel">
        <div className="agri-gov-panel-head">
          <div>
            <h3 className="agri-gov-panel-title">
              <FileText size={17} style={{ color: '#DC143C' }} />
              कृषि सामग्री तथा पशु औषधि माग, स्वीकृति एवं वितरण प्रणाली
            </h3>
            <p className="agri-gov-panel-desc">
              कृषि विकास शाखा र पशु सेवा शाखाबाट कृषक, समूह तथा सहकारीलाई प्रदान गरिने बीउबिजन, औजार र पशु औषधि/खोपको एकीकृत माग तथा म.ले.प. प्रिन्ट अभिलेख।
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => openCreateModal('agriculture')}
              className="agri-gov-btn agri-gov-btn-primary"
            >
              <Sprout size={15} />
              <span>+ कृषि सामग्री माग फारम</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateModal('livestock')}
              className="agri-gov-btn agri-gov-btn-crimson"
            >
              <Stethoscope size={15} />
              <span>+ पशु औषधि / खोप माग फारम</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="agri-gov-kpi-grid">
        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#003893' }}>
          <div className="agri-gov-kpi-label">जम्मा माग / निवेदन</div>
          <div className="agri-gov-kpi-val" style={{ color: '#0f172a' }}>{toNepaliDigits(summary.totalRequests)}</div>
          <div className="agri-gov-kpi-foot">
            कृषि: {toNepaliDigits(summary.agriCount)} • पशु सेवा: {toNepaliDigits(summary.vetCount)}
          </div>
        </div>
        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#d97706' }}>
          <div className="agri-gov-kpi-label">स्वीकृतिको प्रतिक्षामा</div>
          <div className="agri-gov-kpi-val" style={{ color: '#b45309' }}>{toNepaliDigits(summary.pendingCount)}</div>
          <div className="agri-gov-kpi-foot">कार्यालयबाट जाँच बाँकी</div>
        </div>
        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#2563eb' }}>
          <div className="agri-gov-kpi-label">स्वीकृत / वितरण तयार</div>
          <div className="agri-gov-kpi-val" style={{ color: '#003893' }}>{toNepaliDigits(summary.approvedCount)}</div>
          <div className="agri-gov-kpi-foot">वितरित भइसकेका: {toNepaliDigits(summary.distributedCount)}</div>
        </div>
        <div className="agri-gov-kpi-card" style={{ borderLeftColor: '#059669' }}>
          <div className="agri-gov-kpi-label">कुल अनुदान मूल्य</div>
          <div className="agri-gov-kpi-val" style={{ color: '#065f46' }}>
            रु. {toNepaliDigits(Math.round(summary.totalSubsidyNpr).toLocaleString())}
          </div>
          <div className="agri-gov-kpi-foot">
            जम्मा लागत: रु. {toNepaliDigits(Math.round(summary.totalEstimatedValueNpr).toLocaleString())}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="agri-gov-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <button
            type="button"
            onClick={() => setBranchFilter('all')}
            className={`agri-gov-btn ${branchFilter === 'all' ? 'agri-gov-btn-primary' : ''}`}
          >
            सबै शाखा
          </button>
          <button
            type="button"
            onClick={() => setBranchFilter('agriculture')}
            className={`agri-gov-btn ${branchFilter === 'agriculture' ? 'agri-gov-btn-primary' : ''}`}
          >
            <Sprout size={14} /> <span>कृषि विकास शाखा</span>
          </button>
          <button
            type="button"
            onClick={() => setBranchFilter('livestock')}
            className={`agri-gov-btn ${branchFilter === 'livestock' ? 'agri-gov-btn-crimson' : ''}`}
          >
            <Stethoscope size={14} /> <span>पशु सेवा शाखा</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="माग नं., कृषक वा सामग्री..."
              className="agri-gov-input"
              style={{ paddingLeft: '2rem', width: '200px' }}
            />
          </div>

          <select
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
            className="agri-gov-select"
          >
            <option value="all">सबै वडा</option>
            {wardNumbers.map((w) => (
              <option key={w} value={String(w)}>
                वडा नं. {toNepaliDigits(w)}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="agri-gov-select"
          >
            <option value="all">सबै अवस्था</option>
            <option value="अनुरोध पेश">अनुरोध पेश</option>
            <option value="स्वीकृत">स्वीकृत</option>
            <option value="वितरित">वितरित</option>
            <option value="अस्वीकृत">अस्वीकृत</option>
          </select>
        </div>
      </div>

      {/* Requisitions Table */}
      <div className="agri-gov-panel">
        <div style={{ overflowX: 'auto' }}>
          <table className="agri-pro-table">
            <thead>
              <tr>
                <th>माग नं. / शाखा</th>
                <th>निवेदक / समूह एवं ठेगाना</th>
                <th>माग गरिएका सामग्री / औषधि</th>
                <th style={{ textAlign: 'right' }}>अनुमानित मूल्य / अनुदान</th>
                <th>अवस्था</th>
                <th style={{ textAlign: 'right' }}>कारबाही तथा प्रिन्ट</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                    <Loader2 size={18} className="dt-spin" style={{ display: 'inline-block', marginRight: '8px' }} />
                    विवरण लोड हुँदैछ...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '3rem 1rem', textAlign: 'center', color: '#64748b' }}>
                    कुनै सामग्री वा औषधि माग अभिलेख फेला परेन। माथिको बटनबाट नयाँ माग फारम दर्ता गर्नुहोस्।
                  </td>
                </tr>
              ) : (
                items.map((req) => (
                  <tr key={req.id}>
                    <td style={{ verticalAlign: 'top' }}>
                      <div style={{ fontWeight: 800, color: '#003893', fontFamily: 'monospace', fontSize: '0.78rem' }}>
                        {req.requisitionNo}
                      </div>
                      <span
                        className={`agri-gov-chip ${req.branchType === 'livestock' ? 'agri-gov-chip-red' : 'agri-gov-chip-blue'}`}
                        style={{ marginTop: '4px' }}
                      >
                        {req.branchType === 'livestock' ? 'पशु सेवा शाखा' : 'कृषि विकास शाखा'}
                      </span>
                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '4px' }}>
                        मिति: {req.requestDateBs || '-'}
                      </div>
                    </td>

                    <td style={{ verticalAlign: 'top' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{req.applicantName}</div>
                      <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                        {req.applicantType} • वडा नं. {toNepaliDigits(req.wardNumber)}
                        {req.toleVillage ? ` (${req.toleVillage})` : ''}
                      </div>
                      {req.contactPhone && (
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          फोन: {toNepaliDigits(req.contactPhone)}
                        </div>
                      )}
                    </td>

                    <td style={{ verticalAlign: 'top' }}>
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        {req.itemCategory}
                      </div>
                      <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.76rem', color: '#475569' }}>
                        {req.items.map((it, idx) => (
                          <li key={idx}>
                            <strong style={{ color: '#0f172a' }}>{it.itemName}</strong>:{' '}
                            <strong style={{ color: '#003893' }}>
                              {toNepaliDigits(it.approvedQty ?? it.requestedQty)} {it.unit}
                            </strong>
                            {it.subsidyPercent > 0 && (
                              <span style={{ color: '#059669', marginLeft: '4px' }}>
                                ({toNepaliDigits(it.subsidyPercent)}% अनुदान)
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </td>

                    <td style={{ verticalAlign: 'top', textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>
                        रु. {toNepaliDigits(Math.round(req.totalEstimatedValueNpr).toLocaleString())}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 700 }}>
                        अनुदान: रु. {toNepaliDigits(Math.round(req.totalSubsidyNpr).toLocaleString())}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        नगद: रु. {toNepaliDigits(Math.round(req.netFarmerPayableNpr).toLocaleString())}
                      </div>
                    </td>

                    <td style={{ verticalAlign: 'top' }}>
                      <span className={statusChipClass(req.status)}>{req.status}</span>
                      {req.approvedBy && (
                        <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '4px' }}>
                          स्वीकृत: {req.approvedBy}
                        </div>
                      )}
                      {req.distributedBy && (
                        <div style={{ fontSize: '0.7rem', color: '#059669' }}>वितरक: {req.distributedBy}</div>
                      )}
                    </td>

                    <td style={{ verticalAlign: 'top', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '4px' }}>
                        {req.status === 'अनुरोध पेश' && (
                          <button
                            type="button"
                            disabled={busyRowId === req.id}
                            onClick={() => handleWorkflowUpdate(req, 'स्वीकृत')}
                            className="agri-gov-btn agri-gov-btn-sm"
                            style={{ background: '#eff6ff', color: '#003893', borderColor: '#bfdbfe' }}
                          >
                            <CheckCircle2 size={12} /> <span>स्वीकृत</span>
                          </button>
                        )}
                        {(req.status === 'अनुरोध पेश' || req.status === 'स्वीकृत') && (
                          <button
                            type="button"
                            disabled={busyRowId === req.id}
                            onClick={() => handleWorkflowUpdate(req, 'वितरित')}
                            className="agri-gov-btn agri-gov-btn-sm"
                            style={{ background: '#ecfdf5', color: '#065f46', borderColor: '#a7f3d0' }}
                          >
                            <PackageCheck size={12} /> <span>वितरित</span>
                          </button>
                        )}
                        {req.status === 'अनुरोध पेश' && (
                          <button
                            type="button"
                            disabled={busyRowId === req.id}
                            onClick={() => handleWorkflowUpdate(req, 'अस्वीकृत')}
                            className="agri-gov-btn agri-gov-btn-sm"
                            style={{ background: '#fef2f2', color: '#b91c1c', borderColor: '#fecaca' }}
                          >
                            <XCircle size={12} /> <span>रद्द</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => printRequisitionVoucher(req)}
                          className="agri-gov-btn agri-gov-btn-sm"
                        >
                          <Printer size={12} /> <span>प्रिन्ट</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyRowId === req.id}
                          onClick={() => handleDelete(req)}
                          className="agri-gov-btn agri-gov-btn-sm"
                          style={{ color: '#b91c1c' }}
                          title="हटाउनुहोस्"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Requisition Modal */}
      {isModalOpen && (
        <div className="agri-gov-modal-backdrop">
          <div className="agri-gov-modal">
            <div className="agri-gov-modal-head">
              <div>
                <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#ffffff' }}>
                  नयाँ {branchType === 'livestock' ? 'पशु औषधि / खोप' : 'कृषि सामग्री / बीउबिजन'} माग एवं वितरण फारम
                </h4>
                <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#dbeafe' }}>
                  आर्थिक वर्ष {activeFiscalYear} • {lh.palikaName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#ffffff', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} style={{ padding: '1.15rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem', fontSize: '0.82rem' }}>
              {/* Branch Switcher + Quick Templates */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 800, color: '#334155' }}>शाखा छनौट:</span>
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setBranchType('agriculture');
                        setItemCategory('बीउबिजन / कृषि सामग्री');
                      }}
                      className={`agri-gov-btn agri-gov-btn-sm ${branchType === 'agriculture' ? 'agri-gov-btn-primary' : ''}`}
                    >
                      कृषि विकास शाखा
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBranchType('livestock');
                        setItemCategory('पशु औषधि / जुका-माटे');
                      }}
                      className={`agri-gov-btn agri-gov-btn-sm ${branchType === 'livestock' ? 'agri-gov-btn-crimson' : ''}`}
                    >
                      पशु सेवा शाखा
                    </button>
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '0.35rem' }}>
                    शीर्षकबाट छिटो थप्नुहोस् (Quick Templates):
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {(branchType === 'livestock' ? VET_PRESETS : AGRI_PRESETS).map((preset, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className="agri-gov-btn agri-gov-btn-sm"
                      >
                        + {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Applicant Details Grid */}
              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>निवेदकको किसिम *</label>
                  <select
                    value={applicantType}
                    onChange={(e) => setApplicantType(e.target.value)}
                    className="agri-gov-select"
                    style={{ width: '100%' }}
                  >
                    <option value="किसान">किसान (व्यक्तिगत)</option>
                    <option value="कृषक समूह">कृषक समूह</option>
                    <option value="कृषि सहकारी">कृषि / दुग्ध सहकारी</option>
                    <option value="पशुपन्छी फार्म">पशुपन्छी / कृषि फार्म</option>
                  </select>
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>निवेदक / समूह / फार्मको नाम *</label>
                  <input
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="उदा. श्री हरियाली कृषक समूह / राम बहादुर तामाङ"
                    className="agri-gov-input"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>वडा नं. *</label>
                  <select
                    value={wardNumber}
                    onChange={(e) => setWardNumber(Number(e.target.value))}
                    className="agri-gov-select"
                    style={{ width: '100%' }}
                  >
                    {wardNumbers.map((w) => (
                      <option key={w} value={w}>
                        वडा नं. {toNepaliDigits(w)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>टोल / गाउँ</label>
                  <input
                    type="text"
                    value={toleVillage}
                    onChange={(e) => setToleVillage(e.target.value)}
                    placeholder="गाउँ वा टोलको नाम"
                    className="agri-gov-input"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>सम्पर्क मोबाइल नं.</label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="९८XXXXXXXX"
                    className="agri-gov-input"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>किसान परिचय / नागरिकता नं.</label>
                  <input
                    type="text"
                    value={farmerId || citizenshipNo}
                    onChange={(e) => {
                      setFarmerId(e.target.value);
                      setCitizenshipNo(e.target.value);
                    }}
                    placeholder="नागरिकता वा किसान कार्ड नं."
                    className="agri-gov-input"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>सामग्री / औषधि वर्ग</label>
                  <input
                    type="text"
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value)}
                    className="agri-gov-input"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>माग मिति (वि.सं.)</label>
                  <input
                    type="text"
                    value={requestDateBs}
                    onChange={(e) => setRequestDateBs(e.target.value)}
                    placeholder="२०८३/०९/०४"
                    className="agri-gov-input"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              {/* Line Items Table */}
              <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
                <div style={{ background: '#f1f5f9', padding: '0.55rem 0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #cbd5e1' }}>
                  <span style={{ fontWeight: 800, color: '#0f172a' }}>माग गरिएका सामग्री / औषधिको विवरण तालिका</span>
                  <button
                    type="button"
                    onClick={addLineItemRow}
                    className="agri-gov-btn agri-gov-btn-primary agri-gov-btn-sm"
                  >
                    <Plus size={12} /> <span>पङ्क्ति थप्नुहोस्</span>
                  </button>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="agri-pro-table" style={{ fontSize: '0.78rem' }}>
                    <thead>
                      <tr>
                        <th>सामग्री / औषधिको नाम *</th>
                        <th style={{ width: '90px' }}>एकाइ</th>
                        <th style={{ width: '80px', textAlign: 'right' }}>परिमाण *</th>
                        <th style={{ width: '95px', textAlign: 'right' }}>दर (रु.)</th>
                        <th style={{ width: '80px', textAlign: 'right' }}>अनुदान %</th>
                        <th style={{ width: '95px' }}>ब्याच नं.</th>
                        <th style={{ width: '40px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {lineItems.map((row, idx) => (
                        <tr key={idx}>
                          <td style={{ padding: '6px' }}>
                            <input
                              type="text"
                              value={row.itemName}
                              onChange={(e) => updateLineItem(idx, 'itemName', e.target.value)}
                              placeholder="सामग्री वा औषधिको नाम"
                              className="agri-gov-input"
                              style={{ width: '100%' }}
                            />
                          </td>
                          <td style={{ padding: '6px' }}>
                            <input
                              type="text"
                              value={row.unit}
                              onChange={(e) => updateLineItem(idx, 'unit', e.target.value)}
                              className="agri-gov-input"
                              style={{ width: '100%' }}
                            />
                          </td>
                          <td style={{ padding: '6px' }}>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={row.requestedQty}
                              onChange={(e) => updateLineItem(idx, 'requestedQty', Number(e.target.value))}
                              className="agri-gov-input"
                              style={{ width: '100%', textAlign: 'right' }}
                            />
                          </td>
                          <td style={{ padding: '6px' }}>
                            <input
                              type="number"
                              min="0"
                              value={row.unitRateNpr}
                              onChange={(e) => updateLineItem(idx, 'unitRateNpr', Number(e.target.value))}
                              className="agri-gov-input"
                              style={{ width: '100%', textAlign: 'right' }}
                            />
                          </td>
                          <td style={{ padding: '6px' }}>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={row.subsidyPercent}
                              onChange={(e) => updateLineItem(idx, 'subsidyPercent', Number(e.target.value))}
                              className="agri-gov-input"
                              style={{ width: '100%', textAlign: 'right' }}
                            />
                          </td>
                          <td style={{ padding: '6px' }}>
                            <input
                              type="text"
                              value={row.batchNo || ''}
                              onChange={(e) => updateLineItem(idx, 'batchNo', e.target.value)}
                              placeholder="ऐच्छिक"
                              className="agri-gov-input"
                              style={{ width: '100%' }}
                            />
                          </td>
                          <td style={{ padding: '6px', textAlign: 'center' }}>
                            {lineItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeLineItemRow(idx)}
                                style={{ background: 'transparent', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '4px' }}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ background: '#f8fafc', padding: '0.55rem 0.85rem', borderTop: '1px solid #cbd5e1', display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '1rem', fontSize: '0.78rem', fontWeight: 800 }}>
                  <span>अनुमानित जम्मा: रु. {toNepaliDigits(formTotals.gross.toLocaleString())}</span>
                  <span style={{ color: '#059669' }}>पालिका अनुदान: रु. {toNepaliDigits(formTotals.subsidy.toLocaleString())}</span>
                  <span style={{ color: '#003893' }}>कृषकले बेहोर्ने: रु. {toNepaliDigits(formTotals.payable.toLocaleString())}</span>
                </div>
              </div>

              <div className="agri-grid-3">
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>प्रयोजन / आवश्यकता</label>
                  <input
                    type="text"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="बाली प्रवर्द्धन, रोग नियन्त्रण वा सिंचाइ विस्तार..."
                    className="agri-gov-input"
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>दर्ता अवस्था</label>
                  <select
                    value={initialStatus}
                    onChange={(e) => setInitialStatus(e.target.value as 'अनुरोध पेश' | 'वितरित')}
                    className="agri-gov-select"
                    style={{ width: '100%' }}
                  >
                    <option value="अनुरोध पेश">माग मात्र दर्ता (अनुरोध पेश)</option>
                    <option value="वितरित">तत्काल वितरण सम्पन्न (वितरित)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="agri-gov-btn"
                >
                  रद्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="agri-gov-btn agri-gov-btn-primary"
                >
                  {isSaving && <Loader2 size={14} className="dt-spin" />}
                  <span>माग फारम सुरक्षित गर्नुहोस्</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {confirmModal}
    </div>
  );
};
