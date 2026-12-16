import React, { lazy, Suspense, useEffect, useState } from 'react';
import {
  Calendar,
  Plus,
  CheckCircle2,
  Edit2,
  Trash2,
  CalendarCheck,
  CalendarRange,
  Check,
} from 'lucide-react';
import axios from 'axios';
import { calculateFiscalYearDates, toNepaliDigits } from '../../../utils/nepaliCalendar';
import { type ConfirmOptions } from '../../../components/common/ConfirmDialog';
import { type FiscalYear } from '../superAdminTypes';

const BsCalendarModal = lazy(() =>
  import('../../../components/common/BsCalendarModal').then((m) => ({ default: m.BsCalendarModal })),
);

interface SuperAdminFiscalYearTabProps {
  fiscalYearsList: FiscalYear[];
  setFiscalYearsList: React.Dispatch<React.SetStateAction<FiscalYear[]>>;
  fyResetTrigger: number;
  showToast: (msg: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

export const SuperAdminFiscalYearTab: React.FC<SuperAdminFiscalYearTabProps> = ({
  fiscalYearsList,
  setFiscalYearsList,
  fyResetTrigger,
  showToast,
  confirm,
}) => {
  // Form states for fiscal year
  const [fyName, setFyName] = useState<string>('');
  const [fyStartBs, setFyStartBs] = useState<string>('');
  const [fyStartAd, setFyStartAd] = useState<string>('');
  const [fyEndBs, setFyEndBs] = useState<string>('');
  const [fyEndAd, setFyEndAd] = useState<string>('');
  const [fyIsActive, setFyIsActive] = useState<boolean>(false);
  const [editFyIndex, setEditFyIndex] = useState<number>(-1);

  // Calendar Modal State
  const [calendarModalOpen, setCalendarModalOpen] = useState<boolean>(false);
  const [calendarTarget, setCalendarTarget] = useState<'start' | 'end'>('start');

  useEffect(() => {
    if (fyResetTrigger > 0) {
      resetFiscalYearForm();
    }
  }, [fyResetTrigger]);

  // Persist Fiscal Years to backend & localStorage
  const saveFiscalYears = async (updatedList: FiscalYear[]) => {
    setFiscalYearsList(updatedList);
    localStorage.setItem('p5_fiscal_years', JSON.stringify(updatedList));

    const token = localStorage.getItem('p5_token');
    const activeFy = updatedList.find((x) => x.isActive);
    const activeName = activeFy ? activeFy.name : '२०८३/०८४';

    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await axios.post(
        '/api/v1/settings/bulk',
        {
          fiscal_years_list: JSON.stringify(updatedList),
          active_fiscal_year: activeName,
        },
        { headers }
      );
      axios.post('/api/v1/fiscal-years/sync', { fiscalYears: updatedList, activeYear: activeName }, { headers }).catch(() => {});
    } catch (err) {
      // Non-blocking warning
    }

    window.dispatchEvent(new CustomEvent('fiscalYearChanged', { detail: { fiscalYear: activeName } }));
    window.dispatchEvent(
      new CustomEvent('fiscalYearsListUpdated', {
        detail: {
          fiscalYears: updatedList.map((x) => ({
            id: (x as any).id || `fy-${x.name}`,
            name: x.name,
            startDateBs: x.startBs,
            endDateBs: x.endBs,
            startDateAd: x.startAd,
            endDateAd: x.endAd,
            isCurrent: x.isActive,
          })),
          activeFiscalYear: activeName,
        },
      })
    );
  };

  // Fiscal Year Preset Selector with Auto-Date Calculations
  const handleSetPreset = (presetName: string) => {
    setFyName(presetName);
    const calculated = calculateFiscalYearDates(presetName);
    if (calculated) {
      setFyStartBs(calculated.startBs);
      setFyStartAd(calculated.startAd);
      setFyEndBs(calculated.endBs);
      setFyEndAd(calculated.endAd);
      showToast(`आ.व. ${presetName} को सुरु र अन्त्य मिति स्वतः भरियो`);
    }
  };

  // Dynamic input typing handler with date math
  const handleFyNameChange = (val: string) => {
    setFyName(val);
    const calculated = calculateFiscalYearDates(val);
    if (calculated) {
      setFyStartBs(calculated.startBs);
      setFyStartAd(calculated.startAd);
      setFyEndBs(calculated.endBs);
      setFyEndAd(calculated.endAd);
    }
  };

  // Open BS Calendar Modal
  const openBsCalendar = (target: 'start' | 'end') => {
    setCalendarTarget(target);
    setCalendarModalOpen(true);
  };

  // Calendar date selected callback
  const handleCalendarDateSelect = (bsDate: string, adDate: string) => {
    if (calendarTarget === 'start') {
      setFyStartBs(bsDate);
      setFyStartAd(adDate);
    } else {
      setFyEndBs(bsDate);
      setFyEndAd(adDate);
    }
  };

  // Add or Edit Fiscal Year
  const handleFiscalYearSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = fyName.trim();
    if (!name) return showToast('कृपया आर्थिक वर्षको नाम प्रविष्ट गर्नुहोस्!');
    if (!fyStartBs) return showToast('कृपया सुरु मिति (वि.सं.) छान्नुहोस्!');
    if (!fyEndBs) return showToast('कृपया अन्त्य मिति (वि.सं.) छान्नुहोस्!');

    let updated = [...fiscalYearsList];
    if (fyIsActive) {
      updated = updated.map((item) => ({ ...item, isActive: false }));
    }

    const newEntry: FiscalYear = {
      name,
      startBs: fyStartBs,
      startAd: fyStartAd,
      endBs: fyEndBs,
      endAd: fyEndAd,
      isActive: fyIsActive,
    };

    if (editFyIndex >= 0 && editFyIndex < updated.length) {
      updated[editFyIndex] = newEntry;
      showToast(`आर्थिक वर्ष ${name} सफलतापूर्वक अद्यावधिक गरियो!`);
    } else {
      const exists = updated.find((x) => x.name === name);
      if (exists) {
        return showToast(`आर्थिक वर्ष ${name} पहिले नै दर्ता भइसकेको छ!`);
      }
      updated.unshift(newEntry);
      showToast(`नयाँ आर्थिक वर्ष ${name} सफलतापूर्वक थपियो!`);
    }

    saveFiscalYears(updated);
    resetFiscalYearForm();
  };

  // Reset form
  const resetFiscalYearForm = () => {
    setFyName('');
    setFyStartBs('');
    setFyStartAd('');
    setFyEndBs('');
    setFyEndAd('');
    setFyIsActive(false);
    setEditFyIndex(-1);
  };

  // Edit action
  const handleEditFiscalYear = (idx: number) => {
    const fy = fiscalYearsList[idx];
    if (!fy) return;
    setEditFyIndex(idx);
    setFyName(fy.name);
    setFyStartBs(fy.startBs || '');
    setFyStartAd(fy.startAd || '');
    setFyEndBs(fy.endBs || '');
    setFyEndAd(fy.endAd || '');
    setFyIsActive(!!fy.isActive);
  };

  // Toggle Active
  const handleToggleFiscalYearActive = (idx: number) => {
    const updated = fiscalYearsList.map((item, i) => ({
      ...item,
      isActive: i === idx,
    }));
    saveFiscalYears(updated);
    showToast(`आर्थिक वर्ष ${fiscalYearsList[idx].name} लाई सक्रिय बनाइयो!`);
  };

  // Delete action
  const handleDeleteFiscalYear = async (idx: number) => {
    const fy = fiscalYearsList[idx];
    if (!fy) return;
    if (fy.isActive) {
      return showToast('सक्रिय आर्थिक वर्ष मेटाउन सकिँदैन! पहिले अर्को वर्षलाई सक्रिय बनाउनुहोस्।');
    }
    if (!(await confirm({ title: 'आर्थिक वर्ष मेटाउने पुष्टि', message: `के तपाईं आर्थिक वर्ष "${fy.name}" मेटाउन निश्चित हुनुहुन्छ?`, tone: 'danger', confirmText: 'मेटाउनुहोस्' }))) return;

    const updated = fiscalYearsList.filter((_, i) => i !== idx);
    saveFiscalYears(updated);
    showToast(`आर्थिक वर्ष ${fy.name} हटाइयो`);
  };

  return (
    <>
      {/* BS Calendar Date Picker Modal */}
      {calendarModalOpen && (
        <Suspense fallback={null}>
          <BsCalendarModal
            isOpen={calendarModalOpen}
            onClose={() => setCalendarModalOpen(false)}
            initialBsDate={calendarTarget === 'start' ? fyStartBs : fyEndBs}
            onSelectDate={handleCalendarDateSelect}
            title={calendarTarget === 'start' ? 'आर्थिक वर्ष सुरु मिति (वि.सं.)' : 'आर्थिक वर्ष अन्त्य मिति (वि.सं.)'}
          />
        </Suspense>
      )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Presets & Header */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '18px',
                  padding: '1.25rem 1.5rem',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 4px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CalendarRange size={22} color="#2563eb" />
                    <span>आर्थिक वर्ष व्यवस्थापन (Fiscal Year Setup)</span>
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>
                    नेपाल सरकारको स्थानीय तहमा प्रयोग हुने आर्थिक वर्ष, सुरु तथा अन्त्य मिति (विक्रम संवत् वि.सं. पात्रो) व्यवस्थापन
                  </p>
                </div>

                {/* Quick Presets */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b' }}>द्रुत वर्ष छान्नुहोस्:</span>
                  <button
                    type="button"
                    onClick={() => handleSetPreset('२०८१/०८२')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '9999px',
                      border: '1px solid #93c5fd',
                      backgroundColor: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    २०८१/०८२
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetPreset('२०८२/०८३')}
                    style={{
                      padding: '5px 14px',
                      borderRadius: '9999px',
                      border: 'none',
                      backgroundColor: '#2563eb',
                      color: '#ffffff',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      boxShadow: '0 4px 10px rgba(37,99,235,0.3)',
                    }}
                  >
                    <Plus size={13} />
                    <span>२०८२/०८३ थप्नुहोस्</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetPreset('२०८३/०८४')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '9999px',
                      border: '1px solid #bbf7d0',
                      backgroundColor: '#f0fdf4',
                      color: '#15803d',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    २०८३/०८४
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetPreset('२०८४/०८५')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '9999px',
                      border: '1px solid #e2e8f0',
                      backgroundColor: '#f8fafc',
                      color: '#475569',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    २०८४/०८५
                  </button>
                </div>
              </div>

              {/* 2-Column Layout: Form (Left) & List (Right) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 380px) 1fr', gap: '1.5rem' }}>
                {/* LEFT: Add / Edit Fiscal Year Card */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '18px',
                    border: '1px solid #e2e8f0',
                    padding: '1.5rem',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.03)',
                    height: 'fit-content',
                  }}
                >
                  <h4
                    style={{
                      fontSize: '1.05rem',
                      fontWeight: 800,
                      color: '#0f172a',
                      marginBottom: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <CalendarCheck size={20} color="#2563eb" />
                    <span>{editFyIndex >= 0 ? `आर्थिक वर्ष सम्पादन (${fyName})` : 'नयाँ आर्थिक वर्ष थप्नुहोस्'}</span>
                  </h4>

                  <form onSubmit={handleFiscalYearSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                    {/* FY Name */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                        आर्थिक वर्ष (उदा. २०८१/०८२) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="उदा. २०८२/०८३"
                        value={fyName}
                        onChange={(e) => handleFyNameChange(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          borderRadius: '10px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          outline: 'none',
                          color: '#0f172a',
                        }}
                      />
                      <small style={{ display: 'block', color: '#64748b', fontSize: '0.72rem', marginTop: '3px' }}>
                        आर्थिक वर्ष लेख्दा सुरु (१ साउन) र अन्त्य (असार मसान्त) मिति स्वतः भरिनेछ
                      </small>
                    </div>

                    {/* Start Date (BS) */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                          सुरु मिति (वि.सं.) *
                        </label>
                        <span style={{ fontSize: '0.7rem', color: '#2563eb', fontWeight: 700, backgroundColor: '#eff6ff', padding: '1px 6px', borderRadius: '4px' }}>
                          १ साउन
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          required
                          readOnly
                          onClick={() => openBsCalendar('start')}
                          placeholder="२०८२-०४-०१"
                          value={fyStartBs}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            borderRadius: '10px',
                            border: '1px solid #cbd5e1',
                            fontSize: '0.88rem',
                            fontWeight: 700,
                            backgroundColor: '#f8fafc',
                            cursor: 'pointer',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => openBsCalendar('start')}
                          style={{
                            padding: '8px 12px',
                            borderRadius: '10px',
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            cursor: 'pointer',
                          }}
                          title="नेपाली पात्रो खोल्नुहोस्"
                        >
                          <Calendar size={16} />
                        </button>
                      </div>
                      {fyStartAd && (
                        <small style={{ display: 'block', color: '#64748b', fontSize: '0.75rem', marginTop: '2px' }}>
                          (ई.सं.: {fyStartAd})
                        </small>
                      )}
                    </div>

                    {/* End Date (BS) */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                          अन्त्य मिति (वि.सं.) *
                        </label>
                        <span style={{ fontSize: '0.7rem', color: '#dc2626', fontWeight: 700, backgroundColor: '#fef2f2', padding: '1px 6px', borderRadius: '4px' }}>
                          मसान्त असार
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          type="text"
                          required
                          readOnly
                          onClick={() => openBsCalendar('end')}
                          placeholder="२०८३-०३-३१"
                          value={fyEndBs}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            borderRadius: '10px',
                            border: '1px solid #cbd5e1',
                            fontSize: '0.88rem',
                            fontWeight: 700,
                            backgroundColor: '#f8fafc',
                            cursor: 'pointer',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => openBsCalendar('end')}
                          style={{
                            padding: '8px 12px',
                            borderRadius: '10px',
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            cursor: 'pointer',
                          }}
                          title="नेपाली पात्रो खोल्नुहोस्"
                        >
                          <Calendar size={16} />
                        </button>
                      </div>
                      {fyEndAd && (
                        <small style={{ display: 'block', color: '#64748b', fontSize: '0.75rem', marginTop: '2px' }}>
                          (ई.सं.: {fyEndAd})
                        </small>
                      )}
                    </div>

                    {/* Active Checkbox */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 0' }}>
                      <input
                        type="checkbox"
                        id="fyActiveCb"
                        checked={fyIsActive}
                        onChange={(e) => setFyIsActive(e.target.checked)}
                        style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                      />
                      <label htmlFor="fyActiveCb" style={{ fontSize: '0.85rem', color: '#334155', fontWeight: 600, cursor: 'pointer' }}>
                        सक्रिय (Active Fiscal Year) बनाउनुहोस्
                      </label>
                    </div>

                    {/* Submit & Reset Buttons */}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="submit"
                        style={{
                          flex: 1,
                          padding: '10px',
                          borderRadius: '10px',
                          backgroundColor: '#2563eb',
                          color: '#ffffff',
                          border: 'none',
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          boxShadow: '0 4px 12px rgba(37,99,235,0.3)',
                        }}
                      >
                        <Check size={18} />
                        <span>{editFyIndex >= 0 ? 'अद्यावधिक गर्नुहोस्' : 'नयाँ आर्थिक वर्ष थप्नुहोस्'}</span>
                      </button>

                      {editFyIndex >= 0 && (
                        <button
                          type="button"
                          onClick={resetFiscalYearForm}
                          style={{
                            padding: '10px 14px',
                            borderRadius: '10px',
                            backgroundColor: '#f1f5f9',
                            color: '#475569',
                            border: '1px solid #cbd5e1',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                          }}
                        >
                          रद्द
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* RIGHT: Fiscal Years Table */}
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '18px',
                    border: '1px solid #e2e8f0',
                    padding: '1.5rem',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.03)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                      आर्थिक वर्षहरूको सूची (Registered Fiscal Years)
                    </h4>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: '9999px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: '#475569',
                      }}
                    >
                      कुल: {toNepaliDigits(fiscalYearsList.length)}
                    </span>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, fontSize: '0.875rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#f8fafc', color: '#475569', textAlign: 'left' }}>
                          <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>आर्थिक वर्ष</th>
                          <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>सुरु मिति (वि.सं. / ई.सं.)</th>
                          <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>अन्त्य मिति (वि.सं. / ई.सं.)</th>
                          <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700 }}>स्थिति</th>
                          <th style={{ padding: '12px 14px', borderBottom: '2px solid #e2e8f0', fontWeight: 700, textAlign: 'right' }}>कार्य (Action)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fiscalYearsList.map((fy, idx) => (
                          <tr key={fy.name} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '14px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div
                                  style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '8px',
                                    backgroundColor: fy.isActive ? '#eff6ff' : '#f8fafc',
                                    color: fy.isActive ? '#2563eb' : '#64748b',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: 700,
                                  }}
                                >
                                  <Calendar size={16} />
                                </div>
                                <span style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>
                                  {fy.name}
                                </span>
                              </div>
                            </td>

                            <td style={{ padding: '14px' }}>
                              <strong style={{ color: '#1d4ed8', display: 'block' }}>{fy.startBs}</strong>
                              <small style={{ color: '#64748b', fontSize: '0.75rem' }}>AD: {fy.startAd}</small>
                            </td>

                            <td style={{ padding: '14px' }}>
                              <strong style={{ color: '#dc2626', display: 'block' }}>{fy.endBs}</strong>
                              <small style={{ color: '#64748b', fontSize: '0.75rem' }}>AD: {fy.endAd}</small>
                            </td>

                            <td style={{ padding: '14px' }}>
                              {fy.isActive ? (
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    padding: '3px 10px',
                                    borderRadius: '9999px',
                                    backgroundColor: '#ecfdf5',
                                    color: '#059669',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    boxShadow: '0 2px 6px rgba(16,185,129,0.15)',
                                  }}
                                >
                                  <CheckCircle2 size={13} />
                                  <span>सक्रिय (Active)</span>
                                </span>
                              ) : (
                                <span
                                  style={{
                                    padding: '3px 10px',
                                    borderRadius: '9999px',
                                    backgroundColor: '#f1f5f9',
                                    color: '#64748b',
                                    fontSize: '0.78rem',
                                    fontWeight: 600,
                                  }}
                                >
                                  निष्क्रिय
                                </span>
                              )}
                            </td>

                            <td style={{ padding: '14px', textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                {!fy.isActive && (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleFiscalYearActive(idx)}
                                    title="सक्रिय बनाउनुहोस्"
                                    style={{
                                      padding: '4px 10px',
                                      borderRadius: '6px',
                                      border: '1px solid #bbf7d0',
                                      backgroundColor: '#f0fdf4',
                                      color: '#15803d',
                                      fontSize: '0.75rem',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    सक्रिय बनाउनुहोस्
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleEditFiscalYear(idx)}
                                  title="सम्पादन गर्नुहोस्"
                                  style={{
                                    padding: '5px 8px',
                                    borderRadius: '6px',
                                    border: '1px solid #cbd5e1',
                                    backgroundColor: '#ffffff',
                                    color: '#2563eb',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <Edit2 size={14} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDeleteFiscalYear(idx)}
                                  title="मेटाउनुहोस्"
                                  style={{
                                    padding: '5px 8px',
                                    borderRadius: '6px',
                                    border: '1px solid #fca5a5',
                                    backgroundColor: '#fff',
                                    color: '#dc2626',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
</div>
                  </div>
                </div>
              </div>
            </div>
    </>
  );
};

export default SuperAdminFiscalYearTab;
