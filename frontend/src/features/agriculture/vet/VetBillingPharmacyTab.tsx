import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Receipt,
  Printer,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  Pill,
} from 'lucide-react';
import {
  vetHospitalApi,
  VetAnimalRecord,
  VetBillLineItem,
  VetBillRecord,
  VetPharmacyCatalogItem,
} from '../../../api/vetHospital';
import { getTodayBsNepali, PAYMENT_METHOD_LABELS } from './vetConstants';

interface Props {
  animals: VetAnimalRecord[];
  searchTerm: string;
  wardFilter: number;
  wardCount: number;
  preselectedAnimalId?: string;
  preselectedVisitId?: string;
  openBillSignal: number;
  onClearPrefill: () => void;
  onPrintBill: (bill: VetBillRecord) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export const VetBillingPharmacyTab: React.FC<Props> = ({
  animals,
  searchTerm,
  wardFilter,
  wardCount,
  preselectedAnimalId,
  preselectedVisitId,
  openBillSignal,
  onClearPrefill,
  onPrintBill,
  onToast,
}) => {
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState<'bills' | 'pharmacy'>('bills');
  const [showBillModal, setShowBillModal] = useState(false);
  const [editingCatalogItem, setEditingCatalogItem] = useState<VetPharmacyCatalogItem | null>(null);

  const [pricingForm, setPricingForm] = useState({
    unitPriceNpr: 0,
    taxPercent: 0,
    reorderLevel: 10,
    manufacturer: '',
    category: 'essential',
    isFreeMunicipal: false,
  });

  const [billForm, setBillForm] = useState({
    animalId: '',
    opdVisitId: '',
    ownerName: '',
    ownerPhone: '',
    ownerWard: 1,
    billDateBs: getTodayBsNepali(),
    consultationFee: 0,
    labFee: 0,
    procedureFee: 0,
    discountAmount: 0,
    paymentMethod: 'cash',
    paymentStatus: 'paid',
    cashierName: '',
    remarks: '',
  });
  const [lineItems, setLineItems] = useState<VetBillLineItem[]>([]);

  const { data: catalog = [], isLoading: loadingCatalog } = useQuery({
    queryKey: ['vet-pharmacy-catalog'],
    queryFn: vetHospitalApi.getPharmacyCatalog,
  });

  const { data: bills = [], isLoading: loadingBills } = useQuery({
    queryKey: ['vet-hospital-bills'],
    queryFn: () => vetHospitalApi.listBills(),
  });

  useEffect(() => {
    if (openBillSignal > 0) {
      const found = animals.find((a) => a.id === preselectedAnimalId);
      setBillForm({
        animalId: found?.id || '',
        opdVisitId: preselectedVisitId || '',
        ownerName: found?.ownerName || '',
        ownerPhone: found?.ownerPhone || '',
        ownerWard: found?.ownerWard || 1,
        billDateBs: getTodayBsNepali(),
        consultationFee: 0,
        labFee: 0,
        procedureFee: 0,
        discountAmount: 0,
        paymentMethod: 'cash',
        paymentStatus: 'paid',
        cashierName: '',
        remarks: '',
      });
      setLineItems([]);
      setShowBillModal(true);
    }
  }, [openBillSignal, preselectedAnimalId, preselectedVisitId, animals]);

  const handleSelectBillAnimal = (animalId: string) => {
    const found = animals.find((a) => a.id === animalId);
    setBillForm((prev) => ({
      ...prev,
      animalId,
      ownerName: found ? found.ownerName : prev.ownerName,
      ownerPhone: found ? found.ownerPhone || '' : prev.ownerPhone,
      ownerWard: found ? found.ownerWard : prev.ownerWard,
    }));
  };

  const addMedicineLine = (medId: string) => {
    const med = catalog.find((c) => c.id === medId);
    if (!med) return;
    setLineItems((prev) => [
      ...prev,
      {
        itemType: 'medicine',
        medicineId: med.id,
        description: med.medicineName,
        quantity: 1,
        unitPrice: med.isFreeMunicipal ? 0 : med.unitPriceNpr,
        batchNumber: med.batchNumber || '',
      },
    ]);
  };

  const computedSummary = useMemo(() => {
    const medTotal = lineItems
      .filter((i) => i.itemType === 'medicine')
      .reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);
    const otherTotal = lineItems
      .filter((i) => i.itemType !== 'medicine')
      .reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);
    const gross =
      (Number(billForm.consultationFee) || 0) +
      (Number(billForm.labFee) || 0) +
      (Number(billForm.procedureFee) || 0) +
      medTotal +
      otherTotal;
    const net = Math.max(0, gross - (Number(billForm.discountAmount) || 0));
    return { medTotal, otherTotal, gross, net };
  }, [billForm, lineItems]);

  const filteredBills = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bills.filter((b) => {
      if (wardFilter > 0 && b.ownerWard !== wardFilter) return false;
      if (!q) return true;
      return (
        b.billNo.toLowerCase().includes(q) ||
        b.ownerName.toLowerCase().includes(q) ||
        (b.ownerPhone || '').toLowerCase().includes(q)
      );
    });
  }, [bills, searchTerm, wardFilter]);

  const totalRevenue = useMemo(
    () => bills.filter((b) => b.paymentStatus === 'paid').reduce((s, b) => s + (b.totalAmount || 0), 0),
    [bills]
  );

  const createBillMutation = useMutation({
    mutationFn: () =>
      vetHospitalApi.createBill({
        animalId: billForm.animalId || undefined,
        opdVisitId: billForm.opdVisitId || undefined,
        ownerName: billForm.ownerName,
        ownerPhone: billForm.ownerPhone,
        ownerWard: billForm.ownerWard,
        billDateBs: billForm.billDateBs,
        consultationFee: Number(billForm.consultationFee) || 0,
        labFee: Number(billForm.labFee) || 0,
        procedureFee: Number(billForm.procedureFee) || 0,
        discountAmount: Number(billForm.discountAmount) || 0,
        paymentMethod: billForm.paymentMethod,
        paymentStatus: billForm.paymentStatus,
        items: lineItems,
        cashierName: billForm.cashierName,
        remarks: billForm.remarks,
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-bills'] });
      queryClient.invalidateQueries({ queryKey: ['vet-pharmacy-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['vet-medicines'] });
      queryClient.invalidateQueries({ queryKey: ['vet-distributions'] });
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-public-summary'] });
      setShowBillModal(false);
      onClearPrefill();
      onToast('success', `बिल रसिद (${created.billNo}) जारी भयो र औषधि स्टक स्वतः अद्यावधिक गरियो!`);
      onPrintBill(created);
    },
    onError: (err: any) => {
      onToast('error', err?.response?.data?.detail || err?.message || 'बिल तयार पार्न सकिएन');
    },
  });

  const markPaidMutation = useMutation({
    mutationFn: (billId: string) =>
      vetHospitalApi.updateBillStatus(billId, { paymentStatus: 'paid' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-hospital-bills'] });
      onToast('success', 'बिल भुक्तानी स्थिति सम्पन्न चिन्ह लगाइयो।');
    },
  });

  const pricingMutation = useMutation({
    mutationFn: () => {
      if (!editingCatalogItem) throw new Error('No medicine selected');
      return vetHospitalApi.updatePharmacyPricing(editingCatalogItem.id, pricingForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vet-pharmacy-catalog'] });
      setEditingCatalogItem(null);
      onToast('success', 'औषधि पसल दररेट सफलतापूर्वक सुरक्षित गरियो।');
    },
    onError: (err: any) => {
      onToast('error', err?.response?.data?.detail || err?.message || 'दररेट सुरक्षित गर्न सकिएन');
    },
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Top Action & Revenue Bar */}
      <div className="agri-glass-card" style={{ padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setSubTab('bills')}
            style={{ padding: '0.48rem 0.95rem', borderRadius: '8px', border: 'none', background: subTab === 'bills' ? '#7c3aed' : '#f1f5f9', color: subTab === 'bills' ? '#fff' : '#334155', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Receipt size={15} /> बिलिङ र रसिद काउन्टर ({bills.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pharmacy')}
            style={{ padding: '0.48rem 0.95rem', borderRadius: '8px', border: 'none', background: subTab === 'pharmacy' ? '#7c3aed' : '#f1f5f9', color: subTab === 'pharmacy' ? '#fff' : '#334155', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Pill size={15} /> औषधि पसल दररेट तथा स्टक ({catalog.length})
          </button>
          <span className="agri-badge agri-badge-success" style={{ marginLeft: '0.5rem' }}>
            जम्मा संकलित रकम: रु. {totalRevenue.toFixed(2)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            onClearPrefill();
            setBillForm({
              animalId: '',
              opdVisitId: '',
              ownerName: '',
              ownerPhone: '',
              ownerWard: 1,
              billDateBs: getTodayBsNepali(),
              consultationFee: 0,
              labFee: 0,
              procedureFee: 0,
              discountAmount: 0,
              paymentMethod: 'cash',
              paymentStatus: 'paid',
              cashierName: '',
              remarks: '',
            });
            setLineItems([]);
            setShowBillModal(true);
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0.55rem 1.05rem', borderRadius: '9px', border: 'none', background: '#7c3aed', color: '#fff', fontWeight: 800, fontSize: '0.84rem', cursor: 'pointer' }}
        >
          <Plus size={16} /> नयाँ उपचार / औषधि बिल काट्नुहोस्
        </button>
      </div>

      {subTab === 'bills' ? (
        <div className="agri-glass-card" style={{ padding: 0 }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="agri-pro-table">
              <thead>
                <tr>
                  <th>रसिद नं. / मिति</th>
                  <th>पशुधनी</th>
                  <th>शुल्क विवरण (उपचार / Lab / औषधि)</th>
                  <th>जम्मा रकम</th>
                  <th style={{ textAlign: 'center' }}>अवस्था र कार्य</th>
                </tr>
              </thead>
              <tbody>
                {loadingBills ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>बिल विवरण लोड हुँदैछ...</td></tr>
                ) : filteredBills.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b' }}>कुनै बिल फेला परेन।</td></tr>
                ) : (
                  filteredBills.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <div style={{ fontWeight: 900, fontFamily: 'monospace', color: '#6b21a8' }}>{b.billNo}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{b.billDateBs || b.createdAt?.slice(0, 10)}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 800 }}>{b.ownerName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>वडा {b.ownerWard} {b.ownerPhone ? `• ${b.ownerPhone}` : ''}</div>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#334155' }}>
                        <div>OPD: रु. {b.consultationFee} | Lab: रु. {b.labFee} | प्रक्रिया: रु. {b.procedureFee}</div>
                        <div style={{ color: '#0369a1' }}>औषधि: रु. {b.medicineSubtotal} ({b.items.filter((i) => i.itemType === 'medicine').length} आइटम)</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 900, fontSize: '1rem', color: '#4c1d95' }}>रु. {b.totalAmount.toFixed(2)}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{PAYMENT_METHOD_LABELS[b.paymentMethod] || b.paymentMethod}</div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: '5px', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
                          <span className={`agri-badge ${b.paymentStatus === 'paid' ? 'agri-badge-success' : b.paymentStatus === 'waived' ? 'agri-badge-info' : 'agri-badge-warning'}`}>
                            {b.paymentStatus === 'paid' ? 'भुक्तानी सम्पन्न' : b.paymentStatus === 'waived' ? 'निःशुल्क' : 'बाँकी'}
                          </span>
                          {b.paymentStatus === 'pending' && (
                            <button type="button" onClick={() => markPaidMutation.mutate(b.id)} title="भुक्तानी सम्पन्न चिन्ह" style={{ padding: '4px 7px', borderRadius: '6px', border: 'none', background: '#d1fae5', color: '#065f46', cursor: 'pointer' }}>
                              <CheckCircle2 size={14} />
                            </button>
                          )}
                          <button type="button" onClick={() => onPrintBill(b)} style={{ padding: '4px 9px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Printer size={13} /> रसिद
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
      ) : (
        /* Pharmacy Catalog Pricing Table */
        <div className="agri-glass-card" style={{ padding: 0 }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="agri-pro-table">
              <thead>
                <tr>
                  <th>औषधिको नाम / ब्याच</th>
                  <th>उपलब्ध स्टक</th>
                  <th>प्रति इकाई दर (रु.)</th>
                  <th>सेवा प्रकार</th>
                  <th style={{ textAlign: 'center' }}>मूल्य सेटिङ</th>
                </tr>
              </thead>
              <tbody>
                {loadingCatalog ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem' }}>लोड हुँदैछ...</td></tr>
                ) : catalog.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem' }}>औषधि पसलमा हाल कोई औषधि दर्ता छैन। "औषधि थप्नुहोस्" बाट थप्नुहोस्।</td></tr>
                ) : (
                  catalog.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: '#0f172a' }}>{c.medicineName}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>ब्याच: {c.batchNumber || '-'} {c.manufacturer ? `• ${c.manufacturer}` : ''}</div>
                      </td>
                      <td style={{ fontWeight: 900, color: c.stockQuantity <= c.reorderLevel ? '#dc2626' : '#059669' }}>
                        {c.stockQuantity} {c.unit}
                      </td>
                      <td style={{ fontWeight: 900, color: '#4c1d95' }}>
                        {c.isFreeMunicipal ? 'रु. ० (निःशुल्क)' : `रु. ${c.unitPriceNpr.toFixed(2)}`}
                      </td>
                      <td>
                        <span className={`agri-badge ${c.isFreeMunicipal ? 'agri-badge-success' : 'agri-badge-info'}`}>
                          {c.isFreeMunicipal ? 'निःशुल्क पालिका अनुदान' : 'सशुल्क औषधि पसल'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatalogItem(c);
                            setPricingForm({
                              unitPriceNpr: c.unitPriceNpr || 0,
                              taxPercent: c.taxPercent || 0,
                              reorderLevel: c.reorderLevel || 10,
                              manufacturer: c.manufacturer || '',
                              category: c.category || 'essential',
                              isFreeMunicipal: c.isFreeMunicipal,
                            });
                          }}
                          style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Edit3 size={13} /> दर सेट
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create Bill & Dispense Pharmacy Medicines */}
      {showBillModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem', overflowY: 'auto' }}>
          <div className="agri-glass-card" style={{ maxWidth: '720px', width: '100%', padding: '1.5rem', background: '#fff', maxHeight: '92vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: '1.1rem', color: '#0f172a' }}>🧾 उपचार शुल्क, परीक्षण र औषधि बिलिङ</h3>
              <button type="button" onClick={() => setShowBillModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!billForm.ownerName) return;
                createBillMutation.mutate();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
            >
              <div className="agri-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>दर्ता भएको पशु (वैकल्पिक)</label>
                  <select value={billForm.animalId} onChange={(e) => handleSelectBillAnimal(e.target.value)} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontWeight: 700 }}>
                    <option value="">-- वाक-इन / सीधै बिल --</option>
                    {animals.map((a) => <option key={a.id} value={a.id}>{a.registrationNo} — {a.ownerName} ({a.species})</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>पशुधनीको नाम *</label>
                  <input type="text" required value={billForm.ownerName} onChange={(e) => setBillForm({ ...billForm, ownerName: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>सम्पर्क नं.</label>
                  <input type="text" value={billForm.ownerPhone} onChange={(e) => setBillForm({ ...billForm, ownerPhone: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>वडा नं.</label>
                  <select value={billForm.ownerWard} onChange={(e) => setBillForm({ ...billForm, ownerWard: parseInt(e.target.value, 10) || 1 })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    {Array.from({ length: wardCount }, (_, i) => i + 1).map((w) => <option key={w} value={w}>वडा {w}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>बिल मिति (वि.सं.)</label>
                  <input type="text" value={billForm.billDateBs} onChange={(e) => setBillForm({ ...billForm, billDateBs: e.target.value })} style={{ width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, marginBottom: '4px' }}>OPD / परामर्श शुल्क (रु.)</label>
                  <input type="number" min={0} value={billForm.consultationFee} onChange={(e) => setBillForm({ ...billForm, consultationFee: parseFloat(e.target.value) || 0 })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, marginBottom: '4px' }}>Lab / परीक्षण शुल्क (रु.)</label>
                  <input type="number" min={0} value={billForm.labFee} onChange={(e) => setBillForm({ ...billForm, labFee: parseFloat(e.target.value) || 0 })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, marginBottom: '4px' }}>उपचार / शल्यक्रिया शुल्क (रु.)</label>
                  <input type="number" min={0} value={billForm.procedureFee} onChange={(e) => setBillForm({ ...billForm, procedureFee: parseFloat(e.target.value) || 0 })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              </div>

              {/* Pharmacy Item Adder */}
              <div style={{ background: '#f5f3ff', padding: '0.75rem', borderRadius: '10px', border: '1px solid #ddd6fe' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '8px', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.82rem', color: '#4c1d95' }}>💊 औषधि पसल आइटम थप्नुहोस् (स्टक स्वतः घट्ने)</strong>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) addMedicineLine(e.target.value);
                      }}
                      style={{ padding: '0.38rem 0.65rem', borderRadius: '7px', border: '1px solid #c4b5fd', fontSize: '0.8rem', fontWeight: 700 }}
                    >
                      <option value="">+ स्टकबाट औषधि छान्नुहोस्...</option>
                      {catalog.map((m) => (
                        <option key={m.id} value={m.id} disabled={m.stockQuantity <= 0}>
                          {m.medicineName} (बाँकी: {m.stockQuantity} {m.unit}) — रु. {m.isFreeMunicipal ? 0 : m.unitPriceNpr}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setLineItems((prev) => [...prev, { itemType: 'lab', description: '', quantity: 1, unitPrice: 0 }])}
                      style={{ padding: '4px 9px', borderRadius: '7px', border: '1px solid #7c3aed', background: '#fff', color: '#6b21a8', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}
                    >
                      + अन्य परीक्षण/सेवा
                    </button>
                  </div>
                </div>

                {lineItems.length === 0 ? (
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>माथिबाट औषधि वा अन्य सेवा आइटम थप्नुहोस्।</div>
                ) : (
                  lineItems.map((it, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 0.7fr 0.9fr 0.9fr auto', gap: '6px', marginBottom: '5px', alignItems: 'center' }}>
                      <input type="text" value={it.description} onChange={(e) => setLineItems((prev) => prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))} placeholder="विवरण" style={{ padding: '0.38rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }} />
                      <input type="number" min={1} value={it.quantity} onChange={(e) => setLineItems((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: parseInt(e.target.value, 10) || 1 } : x)))} style={{ padding: '0.38rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }} />
                      <input type="number" min={0} step="0.5" value={it.unitPrice} onChange={(e) => setLineItems((prev) => prev.map((x, i) => (i === idx ? { ...x, unitPrice: parseFloat(e.target.value) || 0 } : x)))} style={{ padding: '0.38rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }} />
                      <div style={{ fontWeight: 800, fontSize: '0.8rem', textAlign: 'right' }}>रु. {(it.quantity * it.unitPrice).toFixed(2)}</div>
                      <button type="button" onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}><Trash2 size={14} /></button>
                    </div>
                  ))
                )}
              </div>

              <div className="agri-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, marginBottom: '4px' }}>छुट / अनुदान (रु.)</label>
                  <input type="number" min={0} value={billForm.discountAmount} onChange={(e) => setBillForm({ ...billForm, discountAmount: parseFloat(e.target.value) || 0 })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, marginBottom: '4px' }}>भुक्तानी माध्यम</label>
                  <select value={billForm.paymentMethod} onChange={(e) => setBillForm({ ...billForm, paymentMethod: e.target.value })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 800, marginBottom: '4px' }}>भुक्तानी अवस्था</label>
                  <select value={billForm.paymentStatus} onChange={(e) => setBillForm({ ...billForm, paymentStatus: e.target.value })} style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}>
                    <option value="paid">भुक्तानी सम्पन्न (Paid)</option>
                    <option value="pending">बाँकी (Pending)</option>
                    <option value="waived">निःशुल्क / मिनाहा (Waived)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                <div style={{ fontSize: '0.82rem', color: '#475569' }}>कुल जम्मा: रु. {computedSummary.gross.toFixed(2)} | छुट: रु. {(billForm.discountAmount || 0).toFixed(2)}</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#4c1d95' }}>अन्तिम रकम: रु. {computedSummary.net.toFixed(2)}</div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button type="button" onClick={() => setShowBillModal(false)} style={{ padding: '0.55rem 1.1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>रद्द</button>
                <button type="submit" disabled={createBillMutation.isPending} style={{ padding: '0.55rem 1.35rem', borderRadius: '8px', border: 'none', background: '#7c3aed', color: '#fff', fontWeight: 800, cursor: 'pointer' }}>
                  {createBillMutation.isPending ? 'जारी हुँदै...' : 'बिल जारी र प्रिन्ट गर्नुहोस्'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Pharmacy Catalog Pricing */}
      {editingCatalogItem && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.72)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div className="agri-glass-card" style={{ maxWidth: '460px', width: '100%', padding: '1.5rem', background: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontWeight: 900, fontSize: '1rem' }}>औषधि दररेट सेटिङ: {editingCatalogItem.medicineName}</h3>
              <button type="button" onClick={() => setEditingCatalogItem(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                pricingMutation.mutate();
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>प्रति इकाई मूल्य (NPR)</label>
                <input type="number" min={0} step="0.5" value={pricingForm.unitPriceNpr} onChange={(e) => setPricingForm({ ...pricingForm, unitPriceNpr: parseFloat(e.target.value) || 0 })} style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>न्यून स्टक चेतावनी सीमा</label>
                <input type="number" min={0} value={pricingForm.reorderLevel} onChange={(e) => setPricingForm({ ...pricingForm, reorderLevel: parseInt(e.target.value, 10) || 0 })} style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, marginBottom: '4px' }}>उत्पादक / कम्पनी</label>
                <input type="text" value={pricingForm.manufacturer} onChange={(e) => setPricingForm({ ...pricingForm, manufacturer: e.target.value })} style={{ width: '100%', padding: '0.48rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: 700, cursor: 'pointer' }}>
                <input type="checkbox" checked={pricingForm.isFreeMunicipal} onChange={(e) => setPricingForm({ ...pricingForm, isFreeMunicipal: e.target.checked })} />
                यो औषधि पालिका अनुदानमा निःशुल्क वितरण हुन्छ
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setEditingCatalogItem(null)} style={{ padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 700 }}>रद्द</button>
                <button type="submit" disabled={pricingMutation.isPending} style={{ padding: '0.5rem 1.2rem', borderRadius: '8px', border: 'none', background: '#7c3aed', color: '#fff', fontWeight: 800 }}>सुरक्षित गर्नुहोस्</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
