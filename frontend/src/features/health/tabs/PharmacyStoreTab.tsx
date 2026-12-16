/**
 * PharmacyStoreTab — extracted from the HealthPage monolith.
 *
 * Presentational tab group only. All state, data and handlers are supplied by
 * HealthPage through a flat view-model, so behaviour is identical to the
 * original inline JSX while keeping the page file maintainable.
 */
import { ShoppingCart, RotateCcw, Pill, Plus, CheckCircle2, FileSpreadsheet, ArrowRightLeft, Boxes, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { MONTHS_NEPALI, toNepaliNumber } from '../healthDisplay';
import { useHealthTenant } from '../healthTenant';

export const PharmacyStoreTab = (props: any) => {
  const tenant = useHealthTenant();
  const {
    activeTab,
    dispensePrescriptionMutation,
    filteredMedicines,
    filteredPrescriptions,
    filteredStockTransfers,
    medicines,
    posSales,
    purchases,
    queryClient,
    rxStatusFilter,
    safePrescriptions,
    safeStockTransfers,
    setHealthExcelInitialTab,
    setRxStatusFilter,
    setSelectedRxPatient,
    setShowHealthExcelModal,
    setShowMedicineModal,
    setShowPosModal,
    setShowPrescriptionModal,
    setShowPurchaseModal,
    setShowReturnBillModal,
    setShowTransferModal,
    setTransferStatusFilter,
    setTransferTypeFilter,
    transferStatusFilter,
    transferTypeFilter,
  } = props;

  return (
    <>
            {activeTab === 'pos' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <ShoppingCart size={22} color="#0284c7" />
                      <span>अस्पताल फार्मेसी काउन्टर बिक्री तथा बिलिङ (Pharmacy POS Management)</span>
                    </h2>
                    <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0 0' }}>
                      द्रुत बारकोड बिलिङ, FEFO अनुसार मौज्दात कटौति, ई-प्रेस्क्रिप्सन आयात र स्वास्थ्य बीमा सह-भुक्तानी
                    </p>
                  </div>
      
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setShowReturnBillModal(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#fff1f2',
                        color: '#be123c',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: '1.5px solid #fecdd3',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(225, 29, 72, 0.08)',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <RotateCcw size={16} />
                      <span>बिल फिर्ता / Refund (Returns Bill)</span>
                    </button>
      
                    <button
                      type="button"
                      onClick={() => setShowPosModal(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        padding: '8px 18px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
                      }}
                    >
                      <ShoppingCart size={16} />
                      <span>+ नयाँ बिल काट्नुहोस् (Open POS)</span>
                    </button>
                  </div>
                </div>
      
                {/* Quick Stats Banner */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                  <div style={{ padding: '12px', backgroundColor: '#f0f9ff', borderRadius: '10px', border: '1px solid #bae6fd' }}>
                    <div style={{ fontSize: '0.75rem', color: '#0369a1', fontWeight: 600 }}>कुल बिक्री संख्या</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>{posSales.length} वटा बिल</div>
                  </div>
                  <div style={{ padding: '12px', backgroundColor: '#f0fdf4', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
                    <div style={{ fontSize: '0.75rem', color: '#15803d', fontWeight: 600 }}>कुल बिक्री राजस्व</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#166534' }}>
                      रु. {posSales.reduce((sum: any, s: any) => sum + Number(s.totalAmount || 0), 0).toLocaleString('ne-NP')}
                    </div>
                  </div>
                  <div style={{ padding: '12px', backgroundColor: '#fffbeb', borderRadius: '10px', border: '1px solid #fde68a' }}>
                    <div style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 600 }}>बीमा सह-भुक्तानी (Co-Pay)</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#92400e' }}>
                      रु. {posSales.reduce((sum: any, s: any) => sum + Number(s.copayAmount || 0), 0).toLocaleString('ne-NP')}
                    </div>
                  </div>
                  <div style={{ padding: '12px', backgroundColor: '#f5f3ff', borderRadius: '10px', border: '1px solid #ddd6fe' }}>
                    <div style={{ fontSize: '0.75rem', color: '#6d28d9', fontWeight: 600 }}>बीमा दावी रकम (To HIB)</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#5b21b6' }}>
                      रु. {posSales.reduce((sum: any, s: any) => sum + Number(s.insuranceClaimAmount || 0), 0).toLocaleString('ne-NP')}
                    </div>
                  </div>
                </div>
      
                {/* Sales Bills Table */}
                <div className="dt-responsive-table-wrapper">
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                        <th style={{ padding: '10px 12px' }}>बिल नं</th>
                        <th style={{ padding: '10px 12px' }}>मिति / समय</th>
                        <th style={{ padding: '10px 12px' }}>ग्राहक / बिरामी</th>
                        <th style={{ padding: '10px 12px' }}>बीमा स्थिति</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>कुल रकम (रु.)</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>सह-भुक्तानी (Co-Pay)</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>बीमा दावी</th>
                        <th style={{ padding: '10px 12px' }}>भुक्तानी प्रकार</th>
                        <th style={{ padding: '10px 12px' }}>बिलर</th>
                      </tr>
                    </thead>
                    <tbody>
                      {posSales.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                            कुनै बिक्री बिल फेला परेन। माथिको '+ नयाँ बिल काट्नुहोस्' बटनबाट नयाँ बिल जारी गर्नुहोस्।
                          </td>
                        </tr>
                      ) : (
                        posSales.map((s: any) => (
                          <tr key={s.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 800, color: '#0284c7', fontFamily: 'monospace' }}>
                              {s.billNo}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#64748b' }}>
                              {s.createdAt ? new Date(s.createdAt).toLocaleDateString('ne-NP') : '२०८१/०५/१५'}
                            </td>
                            <td style={{ padding: '10px 12px', fontWeight: 700 }}>
                              {s.patientName}
                              {s.patientNo && <div style={{ fontSize: '0.7rem', color: '#64748b' }}>MRN: {s.patientNo}</div>}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              {s.isInsured ? (
                                <span style={{ backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', padding: '2px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
                                  🛡️ HIB बीमित ({s.copayPercent}%)
                                </span>
                              ) : (
                                <span style={{ color: '#64748b', fontSize: '0.72rem' }}>सामान्य (Private)</span>
                              )}
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800 }}>
                              रु. {Number(s.totalAmount).toFixed(2)}
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'right', color: '#dc2626', fontWeight: 700 }}>
                              रु. {Number(s.copayAmount).toFixed(2)}
                            </td>
                            <td style={{ padding: '10px 12px', textAlign: 'right', color: '#16a34a', fontWeight: 700 }}>
                              रु. {Number(s.insuranceClaimAmount).toFixed(2)}
                            </td>
                            <td style={{ padding: '10px 12px', textTransform: 'uppercase', fontSize: '0.74rem' }}>
                              {s.paymentMode}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#475569' }}>
                              {s.billerName}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {activeTab === 'medicines' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                {/* ── 1. PHARMACY DISPENSING COUNTER (फार्मेसी काउन्टर) ── */}
                <div
                  style={{
                    padding: '1.25rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '12px',
                    border: '1.5px solid #cbd5e1',
                    marginBottom: '1.5rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '38px', height: '38px', borderRadius: '8px', backgroundColor: '#059669', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Pill size={22} />
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                          अस्पताल फार्मेसी काउन्टर (Doctor E-Prescription & Pharmacy Dispense Queue)
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
                          चिकित्सकले लेखेका प्रेस्क्रिप्सन अनुसार औषधि वितरण गर्नुहोस् — वितरण गर्दा मौज्दात (Stock) स्वतः घट्नेछ
                        </p>
                      </div>
                    </div>
      
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => setRxStatusFilter('all')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #cbd5e1',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: rxStatusFilter === 'all' ? '#059669' : '#ffffff',
                          color: rxStatusFilter === 'all' ? '#ffffff' : '#475569',
                          cursor: 'pointer',
                        }}
                      >
                        सबै ({safePrescriptions.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setRxStatusFilter('pending')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #fed7aa',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: rxStatusFilter === 'pending' ? '#ea580c' : '#ffffff',
                          color: rxStatusFilter === 'pending' ? '#ffffff' : '#c2410c',
                          cursor: 'pointer',
                        }}
                      >
                        वितरण बाँकी ({safePrescriptions.filter((r: any) => r.dispenseStatus === 'pending').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setRxStatusFilter('dispensed')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          border: '1px solid #bbf7d0',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: rxStatusFilter === 'dispensed' ? '#16a34a' : '#ffffff',
                          color: rxStatusFilter === 'dispensed' ? '#ffffff' : '#15803d',
                          cursor: 'pointer',
                        }}
                      >
                        वितरण सम्पन्न ({safePrescriptions.filter((r: any) => r.dispenseStatus === 'dispensed').length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRxPatient(null);
                          setShowPrescriptionModal(true);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: '#059669',
                          color: '#ffffff',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <Plus size={14} /> + नयाँ प्रेस्क्रिप्सन
                      </button>
                    </div>
                  </div>
      
                  {/* Prescriptions List / Cards */}
                  {filteredPrescriptions.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '1.5rem', color: '#64748b', fontSize: '0.85rem' }}>
                      हाल कुनै प्रेस्क्रिप्सन फेला परेन।
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '0.75rem' }}>
                      {filteredPrescriptions.map((rx: any) => {
                        const isPending = rx.dispenseStatus === 'pending';
                        return (
                          <div
                            key={rx.id}
                            style={{
                              backgroundColor: '#ffffff',
                              borderRadius: '8px',
                              border: `1.5px solid ${isPending ? '#fed7aa' : '#bbf7d0'}`,
                              padding: '12px',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                            }}
                          >
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                <span style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.9rem' }}>{rx.rxNumber}</span>
                                <span
                                  style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    padding: '2px 8px',
                                    borderRadius: '9999px',
                                    backgroundColor: isPending ? '#ffedd5' : '#dcfce7',
                                    color: isPending ? '#c2410c' : '#15803d',
                                  }}
                                >
                                  {isPending ? '⏳ वितरण बाँकी' : '✓ वितरण भइसकेको'}
                                </span>
                              </div>
      
                              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0f172a' }}>
                                {rx.patientName} ({rx.patientAge} वर्ष, {rx.patientGender})
                                {rx.isInsured && (
                                  <span style={{ marginLeft: '6px', fontSize: '0.7rem', color: '#059669', backgroundColor: '#ecfdf5', padding: '1px 6px', borderRadius: '4px', border: '1px solid #a7f3d0' }}>
                                    HIB बीमित
                                  </span>
                                )}
                              </div>
      
                              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                                डाक्टर: {rx.doctorName} • वडा नं. {rx.wardNumber}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#dc2626', fontWeight: 600, marginTop: '2px' }}>
                                निदान: {rx.diagnosis}
                              </div>
      
                              {/* Prescribed Meds */}
                              <div style={{ backgroundColor: '#f8fafc', padding: '6px 8px', borderRadius: '6px', marginTop: '8px', fontSize: '0.75rem' }}>
                                <div style={{ fontWeight: 700, color: '#334155', marginBottom: '2px' }}>औषधि:</div>
                                <ul style={{ margin: 0, paddingLeft: '1rem', color: '#475569' }}>
                                  {Array.isArray(rx.medicines) &&
                                    rx.medicines.map((m: any, mIdx: any) => (
                                      <li key={mIdx}>
                                        <strong>{m.medicineName}</strong>: {m.dosage} ({m.frequency}) • {m.quantity} थान
                                      </li>
                                    ))}
                                </ul>
                              </div>
                            </div>
      
                            <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px dashed #e2e8f0' }}>
                              {isPending ? (
                                <button
                                  type="button"
                                  disabled={dispensePrescriptionMutation.isPending}
                                  onClick={async () => {
                                    try {
                                      await dispensePrescriptionMutation.mutateAsync({ id: rx.id, pharmacistName: 'फार्मेसी अधिकृत रामशरण कार्की' });
                                      toast.success(`औषधि वितरण सम्पन्न भयो र ${rx.rxNumber} को मौज्दात e-LMIS बाट घटाइयो !`);
                                    } catch {
                                      toast.error('औषधि वितरण गर्दा त्रुटि भयो।');
                                    }
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '6px 12px',
                                    backgroundColor: '#059669',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px',
                                  }}
                                >
                                  <CheckCircle2 size={14} />
                                  <span>औषधि वितरण गर्नुहोस् (Dispense & Deduct Stock)</span>
                                </button>
                              ) : (
                                <div style={{ fontSize: '0.72rem', color: '#16a34a', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <CheckCircle2 size={13} />
                                  <span>वितरण सम्पन्न: {rx.dispensedBy || 'फार्मेसी अधिकृत'} ({rx.dispensedAt ? new Date(rx.dispensedAt).toLocaleDateString('ne-NP') : 'सम्पन्न'})</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
      
                {/* ── 2. MEDICINE INVENTORY TABLE ── */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Pill size={20} color="#0284c7" />
                      <span>निःशुल्क औषधि मौज्दात व्यवस्थापन (e-LMIS Inventory)</span>
                    </h2>
                    <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0 0' }}>
                      वडागत स्वास्थ्य चौकीहरूमा नेपाल सरकारले उपलब्ध गराउने ९८ प्रकारका अत्यावश्यक औषधिको आपूर्ति तथा मौज्दात
                    </p>
                  </div>
      
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setHealthExcelInitialTab('medicines');
                        setShowHealthExcelModal(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
                      }}
                      title="निःशुल्क औषधि मौज्दात Excel बाट अपलोड गर्नुहोस्"
                    >
                      <FileSpreadsheet size={16} />
                      <span>Excel बाट औषधि मौज्दात</span>
                    </button>
      
                    <button
                      type="button"
                      onClick={() => setShowMedicineModal(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#0284c7',
                        color: '#ffffff',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      <Plus size={16} />
                      <span>+ नयाँ औषधि थप्नुहोस्</span>
                    </button>
      
                    <button
                      type="button"
                      onClick={() => setShowTransferModal(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#4f46e5',
                        color: '#ffffff',
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        boxShadow: '0 2px 6px rgba(79, 70, 229, 0.25)',
                      }}
                      title="स्वास्थ्य संस्था बीच औषधि मौज्दात ट्रान्सफर वा म्याद मिन्हा गर्नुहोस्"
                    >
                      <ArrowRightLeft size={16} />
                      <span>+ औषधि स्थानान्तरण (Transfer)</span>
                    </button>
                  </div>
                </div>
      
                <div style={{ flexWrap: 'wrap' }}>
                  <div className="dt-responsive-table-wrapper">
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>औषधिको नाम</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>प्रकार / समूह</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>स्वास्थ्य संस्था / वडा</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>ब्याच नं</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>हालको मौज्दात</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>म्याद सकिने मिति</th>
                        <th style={{ padding: '10px 12px', fontWeight: 700 }}>स्थिति</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMedicines.map((m: any) => {
                        const isLow = m.stockQuantity <= m.minimumRequiredStock;
      
                        return (
                          <tr key={m.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>
                              <div>{m.medicineName}</div>
                              {m.genericName && <small style={{ color: '#475569' }}>जेनेरिक: {m.genericName}</small>}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <span
                                style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontSize: '0.74rem',
                                  fontWeight: 600,
                                  backgroundColor: '#f1f5f9',
                                  color: '#475569',
                                }}
                              >
                                {m.category === 'essential'
                                  ? 'अत्यावश्यक'
                                  : m.category === 'antibiotic'
                                  ? 'एन्टिबायोटिक'
                                  : m.category === 'mch'
                                  ? 'मातृ-शिशु'
                                  : 'आकस्मिक'}
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px', color: '#334155' }}>
                              <div>{m.healthFacilityName}</div>
                              <small style={{ color: '#475569' }}>वडा नं. {m.wardNumber}</small>
                            </td>
                            <td style={{ padding: '10px 12px', color: '#475569', fontSize: '0.8rem' }}>{m.batchNo || '-'}</td>
                            <td style={{ padding: '10px 12px' }}>
                              <strong style={{ color: isLow ? '#dc2626' : '#15803d', fontSize: '0.92rem' }}>
                                {m.stockQuantity}
                              </strong>{' '}
                              {m.unit}
                              <div style={{ fontSize: '0.7rem', color: '#475569' }}>न्यूनतम: {m.minimumRequiredStock}</div>
                            </td>
                            <td style={{ padding: '10px 12px', color: '#475569' }}>{m.expiryDate || '-'}</td>
                            <td style={{ padding: '10px 12px' }}>
                              <span
                                style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  backgroundColor: isLow ? '#fee2e2' : '#dcfce7',
                                  color: isLow ? '#991b1b' : '#15803d',
                                  border: `1px solid ${isLow ? '#fecaca' : '#bbf7d0'}`,
                                }}
                              >
                                {isLow ? '⚠️ न्यून मौज्दात' : '✓ पर्याप्त मौज्दात'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
      </div>
                </div>
              </div>
            )}
            {activeTab === 'purchase' && (
              <div className="dt-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Boxes size={22} color="#0284c7" />
                      <span>खरिद व्यवस्थापन तथा दाखिला प्रतिवेदन (Purchase Management & GRN)</span>
                    </h2>
                    <p style={{ fontSize: '0.8rem', color: '#475569', margin: '3px 0 0 0' }}>
                      नेपाल सरकार म.ले.प. फाराम नं ४०३/४०१ अनुसार औषधि खरिद, आपूर्तिकर्ता भुक्तानी र ब्याच-वाइज जिन्सी दाखिला
                    </p>
                  </div>
      
                  <button
                    type="button"
                    onClick={() => setShowPurchaseModal(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: '#0284c7',
                      color: '#ffffff',
                      padding: '8px 18px',
                      borderRadius: '8px',
                      border: 'none',
                      fontWeight: 700,
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
                    }}
                  >
                    <Plus size={16} />
                    <span>+ नयाँ दाखिला प्रविष्टि (New GRN)</span>
                  </button>
                </div>
      
                {/* Purchases Table */}
                <div className="dt-responsive-table-wrapper">
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                        <th style={{ padding: '10px 12px' }}>दाखिला नं (GRN)</th>
                        <th style={{ padding: '10px 12px' }}>सप्लायर बिल नं</th>
                        <th style={{ padding: '10px 12px' }}>आपूर्तिकर्ताको नाम</th>
                        <th style={{ padding: '10px 12px' }}>दाखिला मिति</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>जम्मा रकम (रु.)</th>
                        <th style={{ padding: '10px 12px' }}>भुक्तानी अवस्था</th>
                        <th style={{ padding: '10px 12px' }}>दाखिला लिने कर्मचारी</th>
                        <th style={{ padding: '10px 12px' }}>कैफियत</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchases.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
                            कुनै खरिद दाखिला प्रतिवेदन फेला परेन। माथिको '+ नयाँ दाखिला प्रविष्टि' थिच्नुहोस्।
                          </td>
                        </tr>
                      ) : (
                        purchases.map((p: any) => (
                          <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                            <td style={{ padding: '10px 12px', fontWeight: 800, color: '#dc2626', fontFamily: 'monospace' }}>
                              {p.grnNo}
                            </td>
                            <td style={{ padding: '10px 12px', fontFamily: 'monospace' }}>{p.invoiceNo}</td>
                            <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>{p.supplierName}</td>
                            <td style={{ padding: '10px 12px', color: '#475569' }}>{p.purchaseDateBs}</td>
                            <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800 }}>
                              रु. {Number(p.totalAmount).toLocaleString('ne-NP')}
                            </td>
                            <td style={{ padding: '10px 12px' }}>
                              <span
                                style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  backgroundColor: p.paymentStatus === 'paid' ? '#dcfce7' : '#fee2e2',
                                  color: p.paymentStatus === 'paid' ? '#166534' : '#991b1b',
                                }}
                              >
                                {p.paymentStatus === 'paid' ? '✓ भुक्तान भइसकेको' : 'उधारो / बाँकी'}
                              </span>
                            </td>
                            <td style={{ padding: '10px 12px' }}>{p.receivedBy}</td>
                            <td style={{ padding: '10px 12px', color: '#64748b', fontSize: '0.75rem' }}>
                              {p.remarks || '-'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {activeTab === 'transfers' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Header Action Bar */}
                <div
                  className="dt-card"
                  style={{
                    padding: '1.25rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    backgroundColor: '#ffffff',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '14px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '38px', height: '38px', borderRadius: '10px', backgroundColor: '#4f46e5', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ArrowRightLeft size={22} />
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                          औषधि मौज्दात ट्रान्सफर तथा अन्तर-शाखा स्थानान्तरण प्रणाली
                        </h3>
                        <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                          केन्द्रीय औषधि भण्डार, {tenant.facilityLabel || tenant.hospitalName} तथा वडास्तरीय स्वास्थ्य चौकीहरू बीच मौज्दात स्थानान्तरण र म्याद विसर्जन
                        </p>
                      </div>
                    </div>
                  </div>
      
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => queryClient.invalidateQueries({ queryKey: ['health-stock-transfers'] })}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#f1f5f9',
                        color: '#334155',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                      }}
                    >
                      <RefreshCw size={15} />
                      <span>ताजा गर्नुहोस्</span>
                    </button>
      
                    <button
                      type="button"
                      onClick={() => setShowTransferModal(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        backgroundColor: '#4f46e5',
                        color: '#ffffff',
                        padding: '9px 18px',
                        borderRadius: '8px',
                        border: 'none',
                        fontWeight: 800,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        boxShadow: '0 3px 10px rgba(79, 70, 229, 0.3)',
                      }}
                    >
                      <Plus size={16} />
                      <span>+ नयाँ स्थानान्तरण / मिन्हा फाराम</span>
                    </button>
                  </div>
                </div>
      
                {/* KPI Summary Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                  <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #e2e8f0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>कुल स्थानान्तरण (Total)</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0f172a', marginTop: '4px' }}>
                      {safeStockTransfers.length} <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>वटा</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '4px' }}>सबै प्रकारका निकासा र स्थानान्तरण</div>
                  </div>
      
                  <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #c7d2fe', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#4338ca', textTransform: 'uppercase' }}>अन्तर-संस्था स्थानान्तरण</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#4338ca', marginTop: '4px' }}>
                      {safeStockTransfers.filter((t: any) => (t.transferType || t.transfer_type) === 'inter_facility').length} <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#6366f1' }}>पटक</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '4px' }}>केन्द्रीय भण्डारबाट स्वास्थ्य चौकीमा</div>
                  </div>
      
                  <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #fed7aa', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#c2410c', textTransform: 'uppercase' }}>आपतकालीन पुनःवितरण</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#c2410c', marginTop: '4px' }}>
                      {safeStockTransfers.filter((t: any) => (t.transferType || t.transfer_type) === 'emergency_reallocation').length} <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#ea580c' }}>पटक</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '4px' }}>संस्था-संस्था बीच तत्काल सापटी</div>
                  </div>
      
                  <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #bbf7d0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#15803d', textTransform: 'uppercase' }}>सम्पन्न / दाखिला भएको</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#15803d', marginTop: '4px' }}>
                      {safeStockTransfers.filter((t: any) => t.status === 'completed').length} <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#16a34a' }}>वटा</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '4px' }}>
                      बाटोमा/ढुवानीमा: <strong>{safeStockTransfers.filter((t: any) => t.status === 'in_transit').length} वटा</strong>
                    </div>
                  </div>
      
                  <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '1rem', border: '1px solid #fecdd3', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#be123c', textTransform: 'uppercase' }}>कुल औषधीय परिमाण</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#be123c', marginTop: '4px' }}>
                      {safeStockTransfers.reduce((acc: number, t: any) => acc + (Number(t.quantity) || 0), 0).toLocaleString('ne-NP')} <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#e11d48' }}>एकाइ</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '4px' }}>ट्याब्लेट, क्याप्सुल, भायल र बोतल</div>
                  </div>
                </div>
      
                {/* Filter Bar */}
                <div
                  style={{
                    padding: '12px 16px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>प्रकार फिल्टर:</span>
                    {[
                      { key: 'all', label: 'सबै प्रकार' },
                      { key: 'inter_facility', label: 'अन्तर-संस्था' },
                      { key: 'emergency_reallocation', label: 'आपतकालीन सापटी' },
                      { key: 'internal_issue', label: 'आन्तरिक निकासा' },
                      { key: 'disposal_expired', label: 'म्याद मिन्हा' },
                    ].map((chip: any) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={() => setTransferTypeFilter(chip.key)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '8px',
                          border: '1px solid',
                          borderColor: transferTypeFilter === chip.key ? '#4f46e5' : '#cbd5e1',
                          backgroundColor: transferTypeFilter === chip.key ? '#eef2ff' : '#ffffff',
                          color: transferTypeFilter === chip.key ? '#4338ca' : '#475569',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
      
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>स्थिति:</span>
                    {[
                      { key: 'all', label: 'सबै' },
                      { key: 'completed', label: '✓ सम्पन्न' },
                      { key: 'in_transit', label: '🚚 बाटोमा' },
                    ].map((chip: any) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={() => setTransferStatusFilter(chip.key)}
                        style={{
                          padding: '5px 12px',
                          borderRadius: '8px',
                          border: '1px solid',
                          borderColor: transferStatusFilter === chip.key ? '#059669' : '#cbd5e1',
                          backgroundColor: transferStatusFilter === chip.key ? '#ecfdf5' : '#ffffff',
                          color: transferStatusFilter === chip.key ? '#065f46' : '#475569',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
      
                {/* Transfers Table */}
                <div className="dt-card" style={{ padding: '0', overflow: 'hidden', border: '1.5px solid #e2e8f0', borderRadius: '14px' }}>
                  <div className="dt-responsive-table-wrapper">
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                          <th style={{ padding: '12px 14px' }}>चलानी नं</th>
                          <th style={{ padding: '12px 14px' }}>स्थानान्तरण प्रकार</th>
                          <th style={{ padding: '12px 14px' }}>पठाउने स्वास्थ्य संस्था / शाखा</th>
                          <th style={{ padding: '12px 14px' }}>पाउने संस्था / वार्ड</th>
                          <th style={{ padding: '12px 14px' }}>औषधि र ब्याच नं</th>
                          <th style={{ padding: '12px 14px', textAlign: 'right' }}>परिमाण</th>
                          <th style={{ padding: '12px 14px' }}>मिति</th>
                          <th style={{ padding: '12px 14px' }}>मागकर्ता / जारी गर्ने</th>
                          <th style={{ padding: '12px 14px' }}>अवस्था</th>
                          <th style={{ padding: '12px 14px' }}>कैफियत</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStockTransfers.length === 0 ? (
                          <tr>
                            <td colSpan={10} style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                              कुनै स्थानान्तरण रेकर्ड फेला परेन। माथिको '+ नयाँ स्थानान्तरण / मिन्हा फाराम' बाट नयाँ निकासा प्रविष्टि गर्नुहोस्।
                            </td>
                          </tr>
                        ) : (
                          filteredStockTransfers.map((t: any) => {
                            const typeLabel =
                              (t.transferType || t.transfer_type) === 'inter_facility'
                                ? 'अन्तर-संस्था स्थानान्तरण'
                                : (t.transferType || t.transfer_type) === 'emergency_reallocation'
                                ? 'आपतकालीन पुनःवितरण'
                                : (t.transferType || t.transfer_type) === 'disposal_expired'
                                ? 'म्याद मिन्हा/विसर्जन'
                                : 'आन्तरिक निकासा';
      
                            const typeColor =
                              (t.transferType || t.transfer_type) === 'inter_facility'
                                ? { bg: '#e0e7ff', text: '#3730a3', border: '#c7d2fe' }
                                : (t.transferType || t.transfer_type) === 'emergency_reallocation'
                                ? { bg: '#ffedd5', text: '#9a3412', border: '#fed7aa' }
                                : (t.transferType || t.transfer_type) === 'disposal_expired'
                                ? { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' }
                                : { bg: '#f1f5f9', text: '#334155', border: '#cbd5e1' };
      
                            const isTransit = t.status === 'in_transit';
      
                            return (
                              <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '12px 14px', fontWeight: 800, fontFamily: 'monospace', color: '#4f46e5' }}>
                                  {t.transferNo || t.transfer_no || t.id.slice(0, 8)}
                                </td>
                                <td style={{ padding: '12px 14px' }}>
                                  <span
                                    style={{
                                      padding: '3px 8px',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                      backgroundColor: typeColor.bg,
                                      color: typeColor.text,
                                      border: `1px solid ${typeColor.border}`,
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {typeLabel}
                                  </span>
                                </td>
                                <td style={{ padding: '12px 14px', fontWeight: 700, color: '#0f172a' }}>
                                  {t.fromLocation || t.from_location || t.fromFacility || '-'}
                                </td>
                                <td style={{ padding: '12px 14px', fontWeight: 700, color: '#0369a1' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <span style={{ color: '#94a3b8' }}>➜</span>
                                    <span>{t.toLocation || t.to_location || t.toFacility || '-'}</span>
                                  </div>
                                </td>
                                <td style={{ padding: '12px 14px' }}>
                                  <div style={{ fontWeight: 800, color: '#0f172a' }}>
                                    {t.medicineName || t.medicine_name}
                                  </div>
                                  {(t.batchNo || t.batch_no) && (
                                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontFamily: 'monospace' }}>
                                      ब्याच: {t.batchNo || t.batch_no}
                                    </div>
                                  )}
                                </td>
                                <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 800, color: '#0f172a' }}>
                                  {Number(t.quantity).toLocaleString('ne-NP')}{' '}
                                  <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 500 }}>
                                    {t.unit || 'एकाइ'}
                                  </span>
                                </td>
                                <td style={{ padding: '12px 14px', color: '#475569', fontSize: '0.78rem' }}>
                                  {t.transferDateBs || t.transfer_date_bs || '२०८१/०५/१५'}
                                </td>
                                <td style={{ padding: '12px 14px', fontSize: '0.76rem' }}>
                                  {t.requestedBy || t.requested_by ? (
                                    <div style={{ color: '#0f172a' }}>
                                      माग: <span style={{ fontWeight: 600 }}>{t.requestedBy || t.requested_by}</span>
                                    </div>
                                  ) : null}
                                  {t.issuedBy || t.issued_by || t.transferredBy ? (
                                    <div style={{ color: '#64748b' }}>
                                      जारी: {t.issuedBy || t.issued_by || t.transferredBy}
                                    </div>
                                  ) : null}
                                </td>
                                <td style={{ padding: '12px 14px' }}>
                                  <span
                                    style={{
                                      padding: '3px 8px',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                      backgroundColor: isTransit ? '#fef3c7' : '#dcfce7',
                                      color: isTransit ? '#b45309' : '#166534',
                                      border: `1px solid ${isTransit ? '#fde68a' : '#bbf7d0'}`,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {isTransit ? '🚚 बाटोमा' : '✓ सम्पन्न'}
                                  </span>
                                </td>
                                <td style={{ padding: '12px 14px', color: '#64748b', fontSize: '0.75rem', maxWidth: '240px' }}>
                                  {t.remarks || '-'}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
    </>
  );
};

export default PharmacyStoreTab;
