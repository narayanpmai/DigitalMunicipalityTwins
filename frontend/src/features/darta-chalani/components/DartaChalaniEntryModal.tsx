import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { dartaChalaniApi } from '../../../api/darta-chalani';
import {
  Inbox,
  Send,
  X,
  CheckCircle,
  Edit2,
  AlertCircle,
  FileText,
  Clock,
  Building,
  Calendar,
  Hash,
} from 'lucide-react';
import { BsCalendarModal } from '../../../components/common/BsCalendarModal';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';
import {
  formatNepaliTime,
  getCurrentTimeStr,
  getInitialTodayBs,
} from '../dartaChalaniHelpers';

export interface DartaChalaniEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'darta' | 'chalani';
  editingRecord: any | null;
  onResetEditing: () => void;
  activeFiscalYear: string;
  BRANCH_OPTIONS: string[];
  defaultBranchName: string;
  dartaCount: number;
  chalaniCount: number;
}

const createEmptyForm = (defaultBranchName: string) => {
  const todayBs = getInitialTodayBs();
  return {
    registrationNo: '',
    dispatchNo: '',
    subject: '',
    senderOrganization: '',
    senderAddress: '',
    senderContact: '',
    recipientOrganization: '',
    recipientAddress: '',
    recipientContact: '',
    letterNo: '',
    senderChalaniNo: '',
    letterDateBs: todayBs,
    letterDateAd: new Date().toISOString().split('T')[0],
    entryDateBs: todayBs,
    entryTime: getCurrentTimeStr(),
    department: defaultBranchName || '',
    assignedOfficer: '',
    remarks: '',
    classification: 'साधारण',
    deliveryMethod: 'हातै',
    pageCount: '१',
    signedBy: 'प्रमुख प्रशासकीय अधिकृत',
  };
};

export const DartaChalaniEntryModal: React.FC<DartaChalaniEntryModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  editingRecord,
  onResetEditing,
  activeFiscalYear,
  BRANCH_OPTIONS,
  defaultBranchName,
  dartaCount,
  chalaniCount,
}) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState(() => createEmptyForm(defaultBranchName));
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarTarget, setCalendarTarget] = useState<'entry' | 'letter'>('entry');

  const resetForm = () => {
    onResetEditing();
    setFormData(createEmptyForm(defaultBranchName));
    setFormError('');
    setFormSuccess(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');
    setFormSuccess(false);

    if (editingRecord) {
      const now = new Date();
      const todayBs = getInitialTodayBs();
      setFormData({
        registrationNo: toNepaliDigits(editingRecord.registrationNo || editingRecord.dartaNo || ''),
        dispatchNo: toNepaliDigits(editingRecord.dispatchNo || ''),
        subject: editingRecord.subject || '',
        senderOrganization: editingRecord.senderName || editingRecord.senderOrganization || '',
        senderAddress: editingRecord.senderAddress || '',
        senderContact: editingRecord.senderContact || '',
        recipientOrganization: editingRecord.receiverName || editingRecord.receiver || '',
        recipientAddress: editingRecord.receiverAddress || '',
        recipientContact: editingRecord.receiverContact || '',
        letterNo: toNepaliDigits(editingRecord.letterRefNo || editingRecord.letterNo || ''),
        senderChalaniNo: toNepaliDigits(editingRecord.senderChalaniNo || ''),
        letterDateBs: toNepaliDigits(
          editingRecord.letterDate || editingRecord.registeredDate || editingRecord.dispatchDate || todayBs
        ),
        letterDateAd:
          editingRecord.registeredDateAd || editingRecord.dispatchDateAd || now.toISOString().split('T')[0],
        entryDateBs: toNepaliDigits(editingRecord.registeredDate || editingRecord.dispatchDate || todayBs),
        entryTime: formatNepaliTime(
          editingRecord.registeredTime || editingRecord.dispatchTime || getCurrentTimeStr()
        ),
        department: editingRecord.department || editingRecord.assignedBranch || defaultBranchName,
        assignedOfficer: editingRecord.assignedOfficer || '',
        remarks: editingRecord.remarks || '',
        classification: editingRecord.classification || editingRecord.priority || 'साधारण',
        deliveryMethod: editingRecord.deliveryMethod || 'हातै',
        pageCount: toNepaliDigits(editingRecord.pageCount || '१'),
        signedBy: editingRecord.signedBy || 'प्रमुख प्रशासकीय अधिकृत',
      });
      return;
    }

    let cancelled = false;
    setFormData(createEmptyForm(defaultBranchName));
    (async () => {
      try {
        const nextData = await dartaChalaniApi.getNextNumbers(activeFiscalYear);
        if (cancelled) return;
        if (nextData) {
          if (activeTab === 'darta') {
            setFormData((prev) => ({
              ...prev,
              registrationNo: toNepaliDigits(nextData.nextDartaNo || '१'),
            }));
          } else {
            setFormData((prev) => ({
              ...prev,
              dispatchNo: toNepaliDigits(nextData.nextChalaniNo || '१'),
            }));
          }
        }
      } catch {
        if (cancelled) return;
        if (activeTab === 'darta') {
          setFormData((prev) => ({ ...prev, registrationNo: toNepaliDigits(dartaCount + 1) }));
        } else {
          setFormData((prev) => ({ ...prev, dispatchNo: toNepaliDigits(chalaniCount + 1) }));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, editingRecord, activeTab, activeFiscalYear, defaultBranchName]);

  const openEntryCalendar = (target: 'entry' | 'letter') => {
    setCalendarTarget(target);
    setCalendarOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (activeTab === 'darta') {
      if (!formData.registrationNo?.trim()) {
        setFormError('दर्ता नम्बर अनिवार्य छ।');
        return;
      }
      if (!formData.senderOrganization.trim()) {
        setFormError('पठाउने कार्यालय वा व्यक्तिको नाम अनिवार्य छ।');
        return;
      }
    } else {
      if (!formData.dispatchNo?.trim()) {
        setFormError('चलानी नम्बर अनिवार्य छ।');
        return;
      }
      if (!formData.recipientOrganization.trim()) {
        setFormError('पाउने कार्यालय वा व्यक्तिको नाम अनिवार्य छ।');
        return;
      }
    }

    if (!formData.subject.trim()) {
      setFormError('पत्रको विषय अनिवार्य छ।');
      return;
    }

    const toEnDigits = (str: string) => (str || '').replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d).toString());
    const parsedPageCount = parseInt(toEnDigits(formData.pageCount || '1'), 10) || 1;

    try {
      if (editingRecord) {
        if (activeTab === 'darta') {
          await dartaChalaniApi.updateDarta(editingRecord.id, {
            registrationNo: formData.registrationNo.trim(),
            registeredDate: formData.entryDateBs || 'मिति उपलब्ध छैन',
            registeredDateAd: formData.letterDateAd,
            registeredTime: formData.entryTime,
            subject: formData.subject,
            senderName: formData.senderOrganization,
            senderAddress: formData.senderAddress,
            senderContact: formData.senderContact,
            senderChalaniNo: formData.senderChalaniNo,
            letterRefNo: formData.letterNo || formData.registrationNo.trim(),
            letterDate: formData.letterDateBs,
            department: formData.department,
            assignedBranch: formData.department,
            assignedOfficer: formData.assignedOfficer,
            classification: formData.classification,
            priority: formData.classification,
            deliveryMethod: formData.deliveryMethod,
            pageCount: parsedPageCount,
            remarks: formData.remarks,
          });
        } else {
          await dartaChalaniApi.updateChalani(editingRecord.id, {
            dispatchNo: formData.dispatchNo.trim(),
            dispatchDate: formData.entryDateBs || 'मिति उपलब्ध छैन',
            dispatchDateAd: formData.letterDateAd,
            dispatchTime: formData.entryTime,
            subject: formData.subject,
            receiverName: formData.recipientOrganization,
            receiverAddress: formData.recipientAddress,
            receiverContact: formData.recipientContact,
            letterRefNo: formData.dispatchNo.trim(),
            department: formData.department,
            signedBy: formData.signedBy || 'प्रमुख प्रशासकीय अधिकृत',
            classification: formData.classification,
            priority: formData.classification,
            deliveryMethod: formData.deliveryMethod,
            pageCount: parsedPageCount,
            remarks: formData.remarks,
          });
        }
      } else {
        if (activeTab === 'darta') {
          await dartaChalaniApi.createDarta({
            registrationNo: formData.registrationNo.trim(),
            registeredDate: formData.entryDateBs || 'मिति उपलब्ध छैन',
            registeredDateAd: formData.letterDateAd,
            registeredTime: formData.entryTime,
            subject: formData.subject,
            senderName: formData.senderOrganization,
            senderAddress: formData.senderAddress,
            senderContact: formData.senderContact,
            senderChalaniNo: formData.senderChalaniNo,
            letterRefNo: formData.letterNo || formData.registrationNo.trim(),
            letterDate: formData.letterDateBs,
            department: formData.department,
            assignedBranch: formData.department,
            assignedOfficer: formData.assignedOfficer,
            classification: formData.classification,
            priority: formData.classification,
            deliveryMethod: formData.deliveryMethod,
            pageCount: parsedPageCount,
            remarks: formData.remarks,
            fiscalYear: activeFiscalYear,
          });
        } else {
          await dartaChalaniApi.createChalani({
            dispatchNo: formData.dispatchNo.trim(),
            dispatchDate: formData.entryDateBs || 'मिति उपलब्ध छैन',
            dispatchDateAd: formData.letterDateAd,
            dispatchTime: formData.entryTime,
            subject: formData.subject,
            receiverName: formData.recipientOrganization,
            receiverAddress: formData.recipientAddress,
            receiverContact: formData.recipientContact,
            letterRefNo: formData.dispatchNo.trim(), // Patra Sankhya is Chalani number itself
            department: formData.department,
            signedBy: formData.signedBy || 'प्रमुख प्रशासकीय अधिकृत',
            classification: formData.classification,
            priority: formData.classification,
            deliveryMethod: formData.deliveryMethod,
            pageCount: parsedPageCount,
            remarks: formData.remarks,
            fiscalYear: activeFiscalYear,
          });
        }
      }

      setFormSuccess(true);
      queryClient.invalidateQueries({ queryKey: ['darta-list'] });
      queryClient.invalidateQueries({ queryKey: ['chalani-list'] });
      setTimeout(() => {
        onClose();
        resetForm();
      }, 1000);
    } catch (err: any) {
      setFormError(err?.message || 'सुरक्षित गर्न सकिएन');
    }
  };

  if (!isOpen) return null;
  const showModal = isOpen;

  return (
    <>
      {showModal && (
        <div
          className="modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(8px)',
            zIndex: 1050,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={(e) => { if (e.target === e.currentTarget) { onClose(); resetForm(); } }}
        >
          <div
            className="modal-panel"
            style={{
              maxWidth: '1060px',
              width: '96vw',
              borderRadius: '8px',
              backgroundColor: '#ffffff',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
              border: '1.5px solid #cbd5e1',
              outline: 'none',
              color: '#0f172a',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header: Compact, Sleek */}
            <div
              style={{
                padding: '0.6rem 1.25rem',
                borderBottom: '1px solid rgba(255,255,255,0.15)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: editingRecord
                  ? '#1B3B6F'
                  : activeTab === 'darta'
                  ? 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)'
                  : 'linear-gradient(135deg, #065f46 0%, #059669 100%)',
                color: '#ffffff',
                borderTopLeftRadius: '16px',
                borderTopRightRadius: '16px',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {editingRecord ? <Edit2 size={16} /> : activeTab === 'darta' ? <Inbox size={18} /> : <Send size={16} />}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h2 style={{ fontSize: '1.02rem', fontWeight: 700, margin: 0, letterSpacing: '-0.01em' }}>
                      {editingRecord
                        ? (activeTab === 'darta' ? `दर्ता विवरण सम्पादन (दर्ता नं. ${formData.registrationNo || '१'})` : `चलानी विवरण सम्पादन (चलानी नं. ${formData.dispatchNo || '१'})`)
                        : (activeTab === 'darta' ? 'नयाँ दर्ता प्रविष्टि' : 'नयाँ चलानी प्रविष्टि')}
                    </h2>
                    <span style={{ backgroundColor: 'rgba(255,255,255,0.22)', padding: '1px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 700 }}>
                      🇳🇵 नेपाल सरकार मानक
                    </span>
                  </div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>
                    {editingRecord
                      ? 'अभिलेखको विवरण सच्याई सुरक्षित गर्नुहोस्'
                      : activeTab === 'darta'
                      ? 'आन्तरिक तथा बाह्य कार्यालयबाट प्राप्त पत्र दर्ता'
                      : 'कार्यालयबाट अन्य निकाय/व्यक्तिमा पठाइने पत्र चलानी'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { onClose(); resetForm(); }}
                style={{
                  background: 'rgba(255,255,255,0.18)',
                  border: 'none',
                  borderRadius: '50%',
                  width: '30px',
                  height: '30px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#ffffff',
                  transition: 'all 0.2s ease',
                }}
                title="फाराम बन्द गर्नुहोस्"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form Container with 2 Balanced Columns */}
            <form
              onSubmit={handleSubmit}
              style={{
                padding: '0.75rem 1.15rem 0.65rem 1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
                overflow: 'visible',
              }}
            >
              {formError && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#fee2e2', color: '#991b1b', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem' }}>
                  <AlertCircle size={15} /><span>{formError}</span>
                </div>
              )}
              {formSuccess && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#dcfce7', color: '#166534', padding: '0.35rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem' }}>
                  <CheckCircle size={15} /><span>सफलतापूर्वक सुरक्षित गरियो!</span>
                </div>
              )}

              {/* 2-COLUMN MAIN BODY */}
              <div className="dt-responsive-grid-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', alignItems: 'stretch' }}>
                {/* ── LEFT COLUMN ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {/* SECTION 1: Number & Date (2 rows, 2 cols each so NO CLIPPING) */}
                  <div style={{ padding: '0.55rem 0.75rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: activeTab === 'darta' ? '#1d4ed8' : '#15803d', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Hash size={14} />
                      <span>खण्ड १: {activeTab === 'darta' ? 'दर्ता' : 'चलानी'} नम्बर तथा मिति विवरण</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {/* Row 1: Reg/Dispatch No + Fiscal Year */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '0.5rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: activeTab === 'darta' ? '#1e3a8a' : '#14532d' }}>
                              {activeTab === 'darta' ? 'दर्ता नं. *' : 'चलानी नं. *'}
                            </label>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, backgroundColor: activeTab === 'darta' ? '#dbeafe' : '#dcfce7', color: activeTab === 'darta' ? '#1d4ed8' : '#15803d', padding: '0 4px', borderRadius: '3px' }}>
                              स्वत: सिफारिस
                            </span>
                          </div>
                          <input
                            className="dt-input"
                            style={{
                              height: '32px',
                              fontWeight: 700,
                              fontSize: '0.95rem',
                              color: activeTab === 'darta' ? '#1e3a8a' : '#14532d',
                              backgroundColor: '#ffffff',
                              borderColor: activeTab === 'darta' ? '#93c5fd' : '#86efac',
                              padding: '0 8px',
                            }}
                            placeholder="१"
                            value={activeTab === 'darta' ? formData.registrationNo : formData.dispatchNo}
                            onChange={e => {
                              const nepVal = toNepaliDigits(e.target.value);
                              if (activeTab === 'darta') setFormData({ ...formData, registrationNo: nepVal });
                              else setFormData({ ...formData, dispatchNo: nepVal });
                            }}
                            required
                          />
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155' }}>आर्थिक वर्ष</label>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#dcfce7', color: '#15803d', padding: '0 4px', borderRadius: '3px' }}>सक्रिय</span>
                          </div>
                          <div
                            className="dt-input"
                            style={{
                              height: '32px',
                              backgroundColor: '#f8fafc',
                              color: '#0f172a',
                              fontWeight: 700,
                              fontSize: '0.84rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'not-allowed',
                              border: '1.5px solid #cbd5e1',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                              outline: 'none',
                              padding: '0 6px',
                            }}
                            title="हाल पालिकामा सक्रिय रहेको चालू आर्थिक वर्ष"
                          >
                            <span>{activeFiscalYear}</span>
                          </div>
                        </div>
                      </div>

                      {/* Row 2: Date BS (wide!) + Time */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.5rem' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155' }}>
                              {activeTab === 'darta' ? 'दर्ता मिति *' : 'चलानी मिति *'}
                            </label>
                            <button
                              type="button"
                              onClick={() => openEntryCalendar('entry')}
                              style={{ fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '0 4px', borderRadius: '3px', border: '1px solid #bfdbfe', cursor: 'pointer' }}
                              title="नेपाली पात्रो खोल्नुहोस्"
                            >
                              पात्रो
                            </button>
                          </div>
                          <div style={{ display: 'flex', gap: '2px' }}>
                            <input
                              className="dt-input"
                              style={{ height: '32px', fontSize: '0.85rem', fontWeight: 700, color: '#0f172a', flex: 1, padding: '0 6px', cursor: 'pointer' }}
                              placeholder="२०८१-०५-२०"
                              value={formData.entryDateBs}
                              onClick={() => openEntryCalendar('entry')}
                              readOnly
                              required
                            />
                            <button
                              type="button"
                              onClick={() => openEntryCalendar('entry')}
                              style={{
                                height: '32px',
                                width: '32px',
                                minWidth: '32px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: activeTab === 'darta' ? '#eff6ff' : '#f0fdf4',
                                border: activeTab === 'darta' ? '1px solid #93c5fd' : '1px solid #86efac',
                                borderRadius: '6px',
                                color: activeTab === 'darta' ? '#1d4ed8' : '#15803d',
                                cursor: 'pointer',
                                padding: 0,
                              }}
                              title="नेपाली पात्रो खोल्नुहोस्"
                            >
                              <Calendar size={14} />
                            </button>
                          </div>
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155' }}>समय</label>
                            <button
                              type="button"
                              onClick={() => {
                                setFormData(prev => ({
                                  ...prev,
                                  entryTime: getCurrentTimeStr()
                                }));
                              }}
                              style={{ fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#f1f5f9', color: '#475569', padding: '0 4px', borderRadius: '3px', border: '1.5px solid #e2e8f0', cursor: 'pointer' }}
                              title="हालको नेपाली समय सेट गर्नुहोस्"
                            >
                              अहिले
                            </button>
                          </div>
                          <div style={{ display: 'flex', gap: '2px' }}>
                            <input
                              className="dt-input"
                              style={{ height: '32px', fontSize: '0.82rem', fontWeight: 600, color: '#0f172a', flex: 1, padding: '0 6px' }}
                              placeholder="१०:३० पूर्वाह्न"
                              value={formData.entryTime}
                              onChange={e => setFormData({ ...formData, entryTime: toNepaliDigits(e.target.value) })}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setFormData(prev => ({
                                  ...prev,
                                  entryTime: getCurrentTimeStr()
                                }));
                              }}
                              style={{
                                height: '32px',
                                width: '30px',
                                minWidth: '30px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: '#f8fafc',
                                border: '1.5px solid #cbd5e1',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                                outline: 'none',
                                borderRadius: '6px',
                                color: '#475569',
                                cursor: 'pointer',
                                padding: 0,
                              }}
                              title="घडी समय अपडेट गर्नुहोस्"
                            >
                              <Clock size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 2: Sender / Recipient Details (3 clean rows) */}
                  <div style={{ padding: '0.55rem 0.75rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.15rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Building size={14} />
                      <span>खण्ड २: {activeTab === 'darta' ? 'पठाउने कार्यालय वा व्यक्तिको विवरण' : 'पाउने कार्यालय वा व्यक्तिको विवरण'}</span>
                    </div>

                    {/* Sender / Recipient Name */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '2px' }}>
                        {activeTab === 'darta' ? 'पठाउने कार्यालय, निकाय वा सेवाग्राहीको नाम *' : 'पाउने कार्यालय, निकाय वा व्यक्तिको नाम *'}
                      </label>
                      <input
                        className="dt-input"
                        style={{ height: '32px', fontSize: '0.84rem', padding: '0 8px' }}
                        placeholder={activeTab === 'darta' ? 'उदा. गृह मन्त्रालय, सिंहदरबार / श्री राम बहादुर श्रेष्ठ' : 'उदा. सहरी विकास तथा भवन निर्माण विभाग, बबरमहल'}
                        value={activeTab === 'darta' ? formData.senderOrganization : formData.recipientOrganization}
                        onChange={e => {
                          if (activeTab === 'darta') setFormData({ ...formData, senderOrganization: e.target.value });
                          else setFormData({ ...formData, recipientOrganization: e.target.value });
                        }}
                        required
                      />
                    </div>

                    {/* Address (Full width) */}
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '2px' }}>ठेगाना (Address)</label>
                      <input
                        className="dt-input"
                        style={{ height: '32px', fontSize: '0.84rem', padding: '0 8px' }}
                        placeholder={activeTab === 'darta' ? 'उदा. काठमाडौं / वडा नं. ४' : 'उदा. बबरमहल, काठमाडौं'}
                        value={activeTab === 'darta' ? formData.senderAddress : formData.recipientAddress}
                        onChange={e => {
                          if (activeTab === 'darta') setFormData({ ...formData, senderAddress: e.target.value });
                          else setFormData({ ...formData, recipientAddress: e.target.value });
                        }}
                      />
                    </div>

                    {/* Darta Specific: Sender Chalani No & Letter Date */}
                    {activeTab === 'darta' ? (
                      <div className="dt-responsive-grid-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '2px' }}>प्राप्त पत्रको चलानी नं.</label>
                          <input
                            className="dt-input"
                            style={{ height: '32px', fontSize: '0.84rem', padding: '0 8px' }}
                            placeholder="उदा. ४५२ / ख-१"
                            value={formData.senderChalaniNo}
                            onChange={e => setFormData({ ...formData, senderChalaniNo: toNepaliDigits(e.target.value) })}
                          />
                        </div>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                            <label style={{ fontSize: '0.74rem', fontWeight: 600, color: '#334155' }}>पत्रको मिति</label>
                            <button
                              type="button"
                              onClick={() => openEntryCalendar('letter')}
                              style={{ fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#eff6ff', color: '#1d4ed8', padding: '0 4px', borderRadius: '3px', border: '1px solid #bfdbfe', cursor: 'pointer' }}
                              title="नेपाली पात्रो खोल्नुहोस्"
                            >
                              पात्रो
                            </button>
                          </div>
                          <div style={{ display: 'flex', gap: '2px' }}>
                            <input
                              className="dt-input"
                              style={{ height: '32px', fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', flex: 1, padding: '0 6px', cursor: 'pointer' }}
                              placeholder="२०८१-०५-२५"
                              value={formData.letterDateBs}
                              onClick={() => openEntryCalendar('letter')}
                              readOnly
                            />
                            <button
                              type="button"
                              onClick={() => openEntryCalendar('letter')}
                              style={{
                                height: '32px',
                                width: '30px',
                                minWidth: '30px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor: '#eff6ff',
                                border: '1px solid #93c5fd',
                                borderRadius: '6px',
                                color: '#1d4ed8',
                                cursor: 'pointer',
                                padding: 0,
                              }}
                              title="पत्रको मिति छान्नुहोस्"
                            >
                              <Calendar size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '2px' }}>बोधार्थ / अतिरिक्त जानकारी</label>
                        <input
                          className="dt-input"
                          style={{ height: '32px', fontSize: '0.84rem', padding: '0 8px' }}
                          placeholder="बोधार्थ वा पठाउने निकायको थप विवरण..."
                          value={formData.senderChalaniNo}
                          onChange={e => setFormData({ ...formData, senderChalaniNo: e.target.value })}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* ── RIGHT COLUMN: Section 3 Letter & Branch Details ── */}
                <div style={{ padding: '0.55rem 0.75rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1.5px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.15rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <FileText size={14} />
                    <span>खण्ड ३: पत्र तथा शाखा सम्बन्धी विवरण</span>
                  </div>

                  {/* Subject */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#334155', marginBottom: '2px' }}>पत्रको विषय (Subject) *</label>
                    <input
                      className="dt-input"
                      style={{ height: '32px', fontSize: '0.84rem', padding: '0 8px' }}
                      placeholder="पत्रको मुख्य विषय स्पष्ट रूपमा लेख्नुहोस्..."
                      value={formData.subject}
                      onChange={e => setFormData({ ...formData, subject: e.target.value })}
                      required
                    />
                  </div>

                  {/* Branch / Section (Full width, Letter Ref No hidden per user request) */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '2px' }}>
                      {activeTab === 'darta' ? 'सम्बन्धित शाखा / फाँट *' : 'पठाउने शाखा / फाँट *'}
                    </label>
                    <select
                      className="dt-select"
                      style={{ width: '100%', height: '32px', fontSize: '0.8rem', padding: '0 6px' }}
                      value={formData.department}
                      onChange={e => setFormData({ ...formData, department: e.target.value })}
                    >
                      {BRANCH_OPTIONS.map(b => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  {/* Priority & Delivery (2 wide columns so options never clip!) */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.5rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '2px' }}>प्राथमिकता (Priority)</label>
                      <select
                        className="dt-select"
                        style={{ width: '100%', height: '32px', fontSize: '0.8rem', padding: '0 6px' }}
                        value={formData.classification}
                        onChange={e => setFormData({ ...formData, classification: e.target.value })}
                      >
                        <option value="साधारण">साधारण (Ordinary)</option>
                        <option value="जरुरी">जरुरी (Urgent)</option>
                        <option value="तुरुन्त">तुरुन्त (Immediate)</option>
                        <option value="अति जरुरी">अति जरुरी (Most Urgent)</option>
                        <option value="गोप्य">गोप्य (Confidential)</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '2px' }}>माध्यम (Delivery)</label>
                      <select
                        className="dt-select"
                        style={{ width: '100%', height: '32px', fontSize: '0.8rem', padding: '0 6px' }}
                        value={formData.deliveryMethod}
                        onChange={e => setFormData({ ...formData, deliveryMethod: e.target.value })}
                      >
                        <option value="हातै">हातै (By Hand)</option>
                        <option value="हुलाक">हुलाक (Postal)</option>
                        <option value="इमेल">इमेल (Email)</option>
                        <option value="फ्याक्स">फ्याक्स (Fax)</option>
                        <option value="कुरियर">कुरियर (Courier)</option>
                      </select>
                    </div>
                  </div>

                  {/* Pages & Officer / Signatory */}
                  <div style={{ display: 'grid', gridTemplateColumns: '0.7fr 1.3fr', gap: '0.5rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '2px' }}>पाना (Pages)</label>
                      <input
                        type="text"
                        className="dt-input"
                        style={{ height: '32px', fontSize: '0.84rem', padding: '0 6px' }}
                        placeholder="१"
                        value={formData.pageCount}
                        onChange={e => setFormData({ ...formData, pageCount: toNepaliDigits(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '2px' }}>
                        {activeTab === 'darta' ? 'जिम्मेवार कर्मचारी / फाँटवाला' : 'हस्ताक्षर गर्ने अधिकारी / पद'}
                      </label>
                      <input
                        className="dt-input"
                        style={{ height: '32px', fontSize: '0.84rem', padding: '0 8px' }}
                        placeholder={activeTab === 'darta' ? 'उदा. शाखा अधिकृत / इन्जिनियर' : 'उदा. प्रमुख प्रशासकीय अधिकृत'}
                        value={activeTab === 'darta' ? formData.assignedOfficer : formData.signedBy}
                        onChange={e => {
                          if (activeTab === 'darta') setFormData({ ...formData, assignedOfficer: e.target.value });
                          else setFormData({ ...formData, signedBy: e.target.value });
                        }}
                      />
                    </div>
                  </div>

                  {/* Remarks: Clean single line input instead of multi-row textarea */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '2px' }}>कैफियत (Remarks)</label>
                    <input
                      className="dt-input"
                      style={{ height: '32px', fontSize: '0.84rem', padding: '0 8px' }}
                      placeholder="कुनै विशेष निर्देशन वा संक्षिप्त कैफियत..."
                      value={formData.remarks}
                      onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons: Compact Footer */}
              <div
                style={{
                  display: 'flex',
                  gap: '0.75rem',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  paddingTop: '0.45rem',
                  borderTop: '1px solid #e2e8f0',
                  marginTop: '0.15rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => { onClose(); resetForm(); }}
                  style={{
                    padding: '0.42rem 1.1rem',
                    borderRadius: '8px',
                    border: '1.5px solid #cbd5e1',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    outline: 'none',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.84rem',
                    transition: 'all 0.15s ease',
                  }}
                >
                  रद्द गर्नुहोस् (Cancel)
                </button>
                <button
                  type="submit"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0.42rem 1.4rem',
                    borderRadius: '8px',
                    backgroundColor: editingRecord
                      ? '#4f46e5'
                      : activeTab === 'darta'
                      ? '#2563eb'
                      : '#16a34a',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: editingRecord
                      ? '0 3px 10px rgba(79, 70, 229, 0.35)'
                      : activeTab === 'darta'
                      ? '0 3px 10px rgba(37, 99, 235, 0.35)'
                      : '0 3px 10px rgba(22, 163, 74, 0.35)',
                    transition: 'all 0.15s ease',
                  }}
                  disabled={formSuccess}
                >
                  <CheckCircle size={16} />
                  <span>
                    {formSuccess
                      ? 'सम्पन्न भयो'
                      : editingRecord
                      ? 'परिवर्तन सुरक्षित गर्नुहोस् (Update)'
                      : activeTab === 'darta'
                      ? 'दर्ता सुरक्षित गर्नुहोस्'
                      : 'चलानी सुरक्षित गर्नुहोस्'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      <BsCalendarModal
        isOpen={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        initialBsDate={calendarTarget === 'entry' ? formData.entryDateBs : formData.letterDateBs}
        onSelectDate={(bsDate, adDate) => {
          if (calendarTarget === 'entry') {
            setFormData((prev) => ({ ...prev, entryDateBs: bsDate }));
          } else {
            setFormData((prev) => ({ ...prev, letterDateBs: bsDate, letterDateAd: adDate }));
          }
        }}
        title={
          calendarTarget === 'entry'
            ? activeTab === 'darta'
              ? 'दर्ता मिति छान्नुहोस् (वि.सं.)'
              : 'चलानी मिति छान्नुहोस् (वि.सं.)'
            : 'पत्रको मिति छान्नुहोस् (Letter Date BS)'
        }
      />
    </>
  );
};
