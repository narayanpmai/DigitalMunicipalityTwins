import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  FileText,
  Printer,
  CheckCircle,
  QrCode,
  Award,
  Check,
  MapPin,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckSquare,
  Paperclip,
  Edit3,
} from 'lucide-react';
import {
  CentralDocumentSheet,
  useLetterheadConfig,
  printElement,
} from '../../../components/common/CentralLetterhead';
import { DEFAULT_REQUIREMENTS, type Tender } from '../procurementConstants';

export interface ProcurementSecondaryTabsProps {
  activeTab: 'evaluation' | 'documents' | 'execution' | 'grievance';
  setActiveTab: (tab: 'registry' | 'evaluation' | 'documents' | 'execution' | 'grievance') => void;
  tenders: Tender[];
  activeEvalTender: Tender | null | undefined;
  setSelectedEvalTender: (tender: Tender | null) => void;
  activeDocTender: Tender | null | undefined;
  setSelectedTenderForDoc: (tender: Tender | null) => void;
  selectedDocType: 'ifb' | 'loi' | 'loa' | 'contract';
  setSelectedDocType: (docType: 'ifb' | 'loi' | 'loa' | 'contract') => void;
  openUploadModal: (tender: Tender) => void;
}

export const ProcurementSecondaryTabs: React.FC<ProcurementSecondaryTabsProps> = ({
  activeTab,
  setActiveTab,
  tenders,
  activeEvalTender,
  setSelectedEvalTender,
  activeDocTender,
  setSelectedTenderForDoc,
  selectedDocType,
  setSelectedDocType,
  openUploadModal,
}) => {
  const lh = useLetterheadConfig();
  const [docTabMode, setDocTabMode] = useState<'official' | 'repository'>('official');

  return (
    <>
      {/* TAB 2: COMPARATIVE EVALUATION MATRIX */}
      {activeTab === 'evaluation' && activeEvalTender && (
        <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>बोलपत्र तुलनात्मक मूल्याङ्कन विवरण</div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '0.25rem 0', color: '#0f172a' }}>
                {activeEvalTender.title}
              </h2>
              <div style={{ fontSize: '0.85rem', color: '#2563eb', fontWeight: 600 }}>
                ठेक्का नं: {activeEvalTender.procurementNo || activeEvalTender.tenderNumber} · इन्जिनियरिङ लागत अनुमान: रु. {Number(activeEvalTender.estimatedAmountNPR || activeEvalTender.estimatedAmount).toLocaleString('ne-NP')}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <select
                value={activeEvalTender.id}
                onChange={(e) => {
                  const f = tenders.find(t => t.id === e.target.value);
                  if (f) setSelectedEvalTender(f);
                }}
                style={{ padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
              >
                {tenders.map(t => (
                  <option key={t.id} value={t.id}>{t.procurementNo} - {t.title.slice(0, 30)}...</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ overflowX: 'auto', marginBottom: '1.5rem' }}>
            <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1', color: '#334155' }}>
                <tr>
                  <th style={{ padding: '0.75rem 1rem' }}>क्र.सं. / र्‍याङ्क</th>
                  <th style={{ padding: '0.75rem 1rem' }}>बोलपत्रदाता (कम्पनी / फर्म)</th>
                  <th style={{ padding: '0.75rem 1rem' }}>कबोल रकम (रु.)</th>
                  <th style={{ padding: '0.75rem 1rem' }}>लागत भन्दा छुट %</th>
                  <th style={{ padding: '0.75rem 1rem' }}>प्रणाली प्रमाणीकरण (Auto-Check)</th>
                  <th style={{ padding: '0.75rem 1rem' }}>सारभूत प्रभावग्राही (Responsive)</th>
                  <th style={{ padding: '0.75rem 1rem' }}>मूल्याङ्कन समिति सिफारिस / कैफियत</th>
                </tr>
              </thead>
              <tbody>
                {activeEvalTender.biddersList && activeEvalTender.biddersList.length > 0 ? (
                  activeEvalTender.biddersList.map((b, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #e2e8f0', background: b.rank === 1 ? '#f0fdf4' : '#fff' }}>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 700, color: b.rank === 1 ? '#15803d' : '#475569' }}>
                        L{b.rank || i + 1} {b.rank === 1 && '👑'}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: '#0f172a' }}>
                        {b.name}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 700, color: '#0f172a' }}>
                        रु. {Number(b.bidAmount).toLocaleString('ne-NP')}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', color: '#047857', fontWeight: 600 }}>
                        {b.discountPct > 0 ? `-${b.discountPct}%` : '0%'}
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.75rem' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: '#166534', background: '#dcfce7', padding: '0.15rem 0.4rem', borderRadius: '4px' }}><Check size={12} /> कर चुक्ता: Valid</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: '#166534', background: '#dcfce7', padding: '0.15rem 0.4rem', borderRadius: '4px' }}><Check size={12} /> बैंक ग्यारेन्टी: Verified</span>
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        {b.responsive ? (
                          <span style={{ background: '#dcfce7', color: '#166534', padding: '0.2rem 0.55rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                            योग्यता पुगेको (Responsive)
                          </span>
                        ) : (
                          <span style={{ background: '#fee2e2', color: '#991b1b', padding: '0.2rem 0.55rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                            कागजात नपुगेको (Non-responsive)
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem 1rem', color: '#334155', fontSize: '0.8rem' }}>
                        {b.remarks || '-'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                      यस बोलपत्रको प्रस्ताव खोल्ने कार्य बाँकी छ वा मूल्याङ्कन विवरण दर्ता भएको छैन।
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
</div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button
              onClick={() => {
                setSelectedTenderForDoc(activeEvalTender);
                setSelectedDocType('loi');
                setActiveTab('documents');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.6rem 1.25rem',
                background: '#d97706',
                border: 'none',
                color: '#fff',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              <Award size={16} /> ७ दिने आशयको सूचना (LOI) जारी तथा प्रिन्ट गर्नुहोस्
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: OFFICIAL DOCUMENTS & PRINT HUB */}
      {activeTab === 'documents' && activeDocTender && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Sub-tab Switcher: Official Print vs Uploaded Documents Repository */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: '#fff',
            padding: '0.75rem 1rem',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setDocTabMode('official')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.6rem 1.15rem',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: docTabMode === 'official' ? '#2563eb' : '#cbd5e1',
                  background: docTabMode === 'official' ? '#eff6ff' : '#fff',
                  color: docTabMode === 'official' ? '#1d4ed8' : '#475569',
                  fontWeight: docTabMode === 'official' ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                <Printer size={16} /> १. आधिकारिक पत्र तथा सूचना मुद्रण (IFB / LOI / Contract)
              </button>

              <button
                type="button"
                onClick={() => setDocTabMode('repository')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.6rem 1.15rem',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: docTabMode === 'repository' ? '#059669' : '#cbd5e1',
                  background: docTabMode === 'repository' ? '#ecfdf5' : '#fff',
                  color: docTabMode === 'repository' ? '#047857' : '#475569',
                  fontWeight: docTabMode === 'repository' ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                <FileSpreadsheet size={16} /> २. 📁 बोलपत्र कागजात, BOQ तथा मापदण्ड रिपोजिटोरी
              </button>
            </div>

            <button
              type="button"
              onClick={() => openUploadModal(activeDocTender)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.6rem 1.25rem',
                borderRadius: '8px',
                border: '1px solid #a7f3d0',
                background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)'
              }}
            >
              <UploadCloud size={16} /> नयाँ कागजात / BOQ अपलोड
            </button>
          </div>

          {docTabMode === 'repository' ? (
            /* Repository View */
            <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.78rem', background: '#eff6ff', color: '#1d4ed8', padding: '0.2rem 0.6rem', borderRadius: '4px', fontWeight: 700 }}>
                    {activeDocTender.procurementNo || activeDocTender.tenderNumber}
                  </span>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0.4rem 0 0.2rem 0' }}>
                    {activeDocTender.title}
                  </h3>
                  <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
                    लागत अनुमान: रु. {Number(activeDocTender.estimatedAmountNPR || activeDocTender.estimatedAmount || 0).toLocaleString('ne-NP')} · धरौटी: रु. {Number(activeDocTender.bidSecurityAmountNPR || activeDocTender.bidSecurityAmount || 0).toLocaleString('ne-NP')}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openUploadModal(activeDocTender)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.6rem 1.15rem',
                    background: '#059669',
                    color: '#fff',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer'
                  }}
                >
                  <Edit3 size={15} /> कागजात तथा मापदण्ड सम्पादन
                </button>
              </div>

              {/* 4 Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
                {/* 1. Notice */}
                <div style={{ border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1.25rem', background: '#eff6ff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: '#1e40af', fontSize: '0.95rem' }}>
                      <FileText size={20} color="#2563eb" /> बोलपत्र सूचना (Notice)
                    </div>
                    <span style={{ fontSize: '0.7rem', background: '#dbeafe', color: '#1e40af', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 700 }}>
                      PDF
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.5, marginBottom: '1rem' }}>
                    फाइल: <strong>{activeDocTender.documents?.find((d: any) => d.type === 'notice')?.filename || `${activeDocTender.procurementNo || 'Notice'}-सूचना.pdf`}</strong><br />
                    प्रकाशन मिति: {activeDocTender.advertisedDateBs || activeDocTender.publishDateBs || 'मिति उपलब्ध छैन'}
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDocType('ifb');
                        setDocTabMode('official');
                      }}
                      style={{ flex: 1, padding: '0.5rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      सूचना हेर्नुहोस्
                    </button>
                    <button
                      type="button"
                      onClick={() => toast('सूचना फाइल डाउनलोड हुँदैछ...')}
                      style={{ padding: '0.5rem 0.75rem', background: '#fff', color: '#1e40af', border: '1px solid #93c5fd', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Download size={14} />
                    </button>
                  </div>
                </div>

                {/* 2. BOQ */}
                <div style={{ border: '1px solid #a7f3d0', borderRadius: '12px', padding: '1.25rem', background: '#ecfdf5' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: '#065f46', fontSize: '0.95rem' }}>
                      <FileSpreadsheet size={20} color="#059669" /> परिमाणको बिल (BOQ)
                    </div>
                    <span style={{ fontSize: '0.7rem', background: '#d1fae5', color: '#065f46', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 700 }}>
                      Excel (.xlsx)
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.5, marginBottom: '1rem' }}>
                    फाइल: <strong>{activeDocTender.documents?.find((d: any) => d.type === 'boq')?.filename || `${activeDocTender.procurementNo || 'Tender'}-BOQ.xlsx`}</strong><br />
                    आईटम: सडक निर्माण, ग्याबियन र कालोपत्रे
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => toast('Excel BOQ डाउनलोड हुँदैछ...')}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.5rem', background: '#059669', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Download size={14} /> Excel BOQ डाउनलोड
                    </button>
                  </div>
                </div>

                {/* 3. Specs / Drawings */}
                <div style={{ border: '1px solid #fed7aa', borderRadius: '12px', padding: '1.25rem', background: '#fff7ed' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: '#9a3412', fontSize: '0.95rem' }}>
                      <Paperclip size={20} color="#ea580c" /> प्राविधिक नक्सा तथा रेखाचित्र
                    </div>
                    <span style={{ fontSize: '0.7rem', background: '#ffedd5', color: '#9a3412', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 700 }}>
                      PDF / Drawings
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.5, marginBottom: '1rem' }}>
                    फाइल: <strong>{activeDocTender.documents?.find((d: any) => d.type === 'drawings')?.filename || 'Detailed-Engineering-Drawings.pdf'}</strong><br />
                    इन्जिनियरिङ स्पेसिफिकेसन तथा क्रस-सेक्सन नक्सा
                  </div>
                  <button
                    type="button"
                    onClick={() => toast('प्राविधिक नक्सा डाउनलोड हुँदैछ...')}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.5rem', background: '#ea580c', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    <Download size={14} /> नक्सा तथा TOR डाउनलोड
                  </button>
                </div>
              </div>

              {/* Requirements List Section */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', background: '#fafafa' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <CheckSquare size={18} color="#059669" /> यस बोलपत्रका लागि तोकिएका न्यूनतम योग्यता तथा सर्तहरू ({activeDocTender.requirements?.length || DEFAULT_REQUIREMENTS.slice(0, 6).length} वटा)
                  </h4>
                  <button
                    type="button"
                    onClick={() => openUploadModal(activeDocTender)}
                    style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    मापदण्ड सम्पादन
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '0.65rem' }}>
                  {(activeDocTender.requirements && activeDocTender.requirements.length > 0 ? activeDocTender.requirements : DEFAULT_REQUIREMENTS.slice(0, 6)).map((req, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#fff', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.82rem', color: '#334155' }}>
                      <CheckCircle size={16} color="#16a34a" style={{ flexShrink: 0 }} />
                      <span>{req}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '1.5rem', alignItems: 'start' }}>
              {/* Doc Nav Sidebar */}
              <div style={{ background: '#fff', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
                <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, marginBottom: '0.75rem' }}>
                  कागजात तथा पत्र छनोट
                </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1.25rem' }}>
              <button
                onClick={() => setSelectedDocType('ifb')}
                style={{
                  textAlign: 'left',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: selectedDocType === 'ifb' ? '#2563eb' : '#e2e8f0',
                  background: selectedDocType === 'ifb' ? '#eff6ff' : '#fff',
                  color: selectedDocType === 'ifb' ? '#1d4ed8' : '#334155',
                  fontWeight: selectedDocType === 'ifb' ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                १. राष्ट्रिय बोलपत्र आह्वान सूचना (IFB)
              </button>

              <button
                onClick={() => setSelectedDocType('loi')}
                style={{
                  textAlign: 'left',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: selectedDocType === 'loi' ? '#2563eb' : '#e2e8f0',
                  background: selectedDocType === 'loi' ? '#eff6ff' : '#fff',
                  color: selectedDocType === 'loi' ? '#1d4ed8' : '#334155',
                  fontWeight: selectedDocType === 'loi' ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                २. ७ दिने आशयको सूचना पत्र (LOI)
              </button>

              <button
                onClick={() => setSelectedDocType('loa')}
                style={{
                  textAlign: 'left',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: selectedDocType === 'loa' ? '#2563eb' : '#e2e8f0',
                  background: selectedDocType === 'loa' ? '#eff6ff' : '#fff',
                  color: selectedDocType === 'loa' ? '#1d4ed8' : '#334155',
                  fontWeight: selectedDocType === 'loa' ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                ३. बोलपत्र स्वीकृति / जमानत पत्र (LoA)
              </button>

              <button
                onClick={() => setSelectedDocType('contract')}
                style={{
                  textAlign: 'left',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: selectedDocType === 'contract' ? '#2563eb' : '#e2e8f0',
                  background: selectedDocType === 'contract' ? '#eff6ff' : '#fff',
                  color: selectedDocType === 'contract' ? '#1d4ed8' : '#334155',
                  fontWeight: selectedDocType === 'contract' ? 700 : 500,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                ४. आधिकारिक ठेक्का सम्झौता पत्र
              </button>
            </div>

            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, marginBottom: '0.5rem' }}>
              बोलपत्र छनोट गर्नुहोस्:
            </div>
            <select
              value={activeDocTender.id}
              onChange={(e) => {
                const f = tenders.find(t => t.id === e.target.value);
                if (f) setSelectedTenderForDoc(f);
              }}
              style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
            >
              {tenders.map(t => (
                <option key={t.id} value={t.id}>{t.procurementNo} ({t.title.slice(0, 24)}...)</option>
              ))}
            </select>

            <button
              onClick={() => printElement('printable-procurement-doc-sheet', 'A4')}
              style={{
                width: '100%',
                marginTop: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0.75rem',
                background: '#0f172a',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.875rem',
                cursor: 'pointer'
              }}
            >
              <Printer size={16} /> यो कागजात प्रिन्ट गर्नुहोस्
            </button>
          </div>

          {/* Printable Sheet View — Dynamic Central Letterhead */}
          <CentralDocumentSheet
            id="printable-procurement-doc-sheet"
            branchTitle="सार्वजनिक खरिद, ई-प्रोक्योरमेन्ट तथा बोलपत्र व्यवस्थापन शाखा"
            patraSankhya={activeDocTender.fiscalYear || lh.activeFiscalYear}
            chalaniNo={
              selectedDocType === 'ifb'
                ? `${activeDocTender.procurementNo}/खरिद-११`
                : selectedDocType === 'loi'
                ? `${activeDocTender.procurementNo}/LOI-०७`
                : selectedDocType === 'loa'
                ? `${activeDocTender.procurementNo}/LoA-०१`
                : activeDocTender.procurementNo
            }
            dateBs={
              selectedDocType === 'ifb'
                ? activeDocTender.advertisedDateBs || activeDocTender.publishDateBs || ''
                : selectedDocType === 'loi'
                ? activeDocTender.loiPublishDateBs || ''
                : activeDocTender.contractDateBs || ''
            }
            showHeader={true}
            showFooter={true}
            showWatermark={true}
            showNepalSambat={true}
            style={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              minHeight: '800px',
              margin: '0 auto',
            }}
          >

            {/* Document Specific Content */}
            {selectedDocType === 'ifb' && (
              <div>
                <div style={{ textAlign: 'center', margin: '1rem 0 1.5rem' }}>
                  <div style={{
                    display: 'inline-block',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#991b1b',
                    fontWeight: 800,
                    fontSize: '1.1rem',
                    padding: '0.4rem 1.5rem',
                    borderRadius: '6px'
                  }}>
                    सिलबन्दी ई-बोलपत्र आह्वानको राष्ट्रिय सूचना
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.4rem' }}>
                    (प्रथम पटक प्रकाशित मिति: {activeDocTender.advertisedDateBs || activeDocTender.publishDateBs || '—'})
                  </div>
                </div>

                <p style={{ lineHeight: 1.8, fontSize: '0.92rem', textAlign: 'justify' }}>
                  यस <strong>{lh.palikaName}</strong> को चालु आर्थिक वर्ष <strong>{activeDocTender.fiscalYear || lh.activeFiscalYear}</strong> को स्वीकृत वार्षिक कार्यक्रम अनुसार देहाय बमोजिमको निर्माण/आपूर्ति कार्यका लागि <strong>सार्वजनिक खरिद ऐन, २०६३</strong> र <strong>सार्वजनिक खरिद नियमावली, २०६४ (संशोधन सहित)</strong> बमोजिम रीतपूर्वक योग्यता पुगेका इच्छुक इजाजतप्राप्त निर्माण व्यवसायी, सप्लायर्स वा फर्महरूबाट सिलबन्दी ई-बोलपत्र (e-Bidding) आह्वान गरिन्छ।
                </p>

                <div style={{ margin: '1.25rem 0', border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
                  <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <tbody>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #cbd5e1' }}>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700, width: '30%' }}>ठेक्का / बोलपत्र संकेत नं:</td>
                        <td style={{ padding: '0.6rem 0.85rem', color: '#1d4ed8', fontWeight: 700 }}>{activeDocTender.procurementNo || activeDocTender.tenderNumber}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700 }}>आयोजना / खरिद कार्यको नाम:</td>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 600 }}>{activeDocTender.title}</td>
                      </tr>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #cbd5e1' }}>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700 }}>इन्जिनियरिङ लागत अनुमान (रु.):</td>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700 }}>रु. {Number(activeDocTender.estimatedAmountNPR || activeDocTender.estimatedAmount).toLocaleString('ne-NP')} (भ्याट बाहेक)</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700 }}>बोलपत्र धरौटी रकम (Bid Security):</td>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700, color: '#dc2626' }}>
                          रु. {Number(activeDocTender.bidSecurityAmountNPR || activeDocTender.bidSecurityAmount || 862500).toLocaleString('ne-NP')} (२.५%)
                        </td>
                      </tr>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #cbd5e1' }}>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700 }}>बोलपत्र फाराम दस्तुर:</td>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 600 }}>रु. {Number(activeDocTender.bidDocFeeNPR || activeDocTender.bidDocFee || 3000).toLocaleString('ne-NP')} (फिर्ता नहुने)</td>
                      </tr>
                      <tr>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700 }}>बोलपत्र दाखिला गर्ने अन्तिम म्याद:</td>
                        <td style={{ padding: '0.6rem 0.85rem', fontWeight: 700, color: '#b91c1c' }}>
                          {activeDocTender.submissionDeadlineBs || activeDocTender.deadlineDateBs || 'मिति उपलब्ध छैन'} दिउँसो १२:०० बजेसम्म
                        </td>
                      </tr>
                    </tbody>
                  </table>
</div>
                </div>

                <div style={{ fontSize: '0.85rem', lineHeight: 1.7, background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px dashed #cbd5e1', marginBottom: '1.5rem' }}>
                  <strong>विशेष सर्त तथा निर्देशनहरू:</strong><br />
                  १. बोलपत्र फारम सार्वजनिक खरिद अनुगमन कार्यालय (PPMO) को वेबसाइट <code>www.bolpatra.gov.np/egp</code> मार्फत मात्र पेश गर्नुपर्नेछ।<br />
                  २. धरौटी रकम गाउँपालिकाको नेपाल बैंक लिमिटेड, मेलम्ची शाखामा रहेको धरौटी खाता नं <strong>१२३०१००००५८</strong> वा मान्यताप्राप्त 'क' वर्गको वाणिज्य बैंकबाट जारी १२० दिने म्याद भएको बिड बन्ड पेश गर्नुपर्नेछ।<br />
                  ३. फाराम दस्तुर आन्तरिक राजस्व खाता नं <strong>१२३०१००००८९</strong> मा जम्मा गरेको सक्कल भौचर e-GP मा अपलोड गर्नुपर्नेछ।
                </div>
              </div>
            )}

            {selectedDocType === 'loi' && (
              <div>
                <div style={{ textAlign: 'center', margin: '1rem 0 1.5rem' }}>
                  <div style={{
                    display: 'inline-block',
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    color: '#1d4ed8',
                    fontWeight: 800,
                    fontSize: '1.15rem',
                    padding: '0.4rem 1.5rem',
                    borderRadius: '6px'
                  }}>
                    बोलपत्र स्वीकृत गर्ने आशयको सूचना (Letter of Intent - LOI)
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.4rem' }}>
                    (सार्वजनिक खरिद ऐन, २०६३ को दफा २७ को उपदफा (२) बमोजिम ७ दिने सूचना)
                  </div>
                </div>

                <p style={{ lineHeight: 1.8, fontSize: '0.92rem', textAlign: 'justify' }}>
                  यस कार्यालयबाट प्रकाशित बोलपत्र आह्वान सूचना नं. <strong>{activeDocTender.procurementNo || activeDocTender.tenderNumber}</strong>, आयोजना: <strong>"{activeDocTender.title}"</strong> का लागि पेश हुन आएका बोलपत्रहरू मध्ये सार्वजनिक खरिद ऐन, २०६३ तथा सार्वजनिक खरिद नियमावली, २०६४ बमोजिम सारभूत रूपमा प्रभावग्राही न्यूनतम मूल्याङ्कित देहायको बोलपत्रदाताको बोलपत्र स्वीकृत गर्ने निर्णय भएको हुँदा सम्बन्धित सबैको जानकारीका लागि यो ७ (सात) दिने आशयको सूचना प्रकाशित गरिएको छ।
                </p>

                <div style={{ margin: '1.5rem 0', border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
                  <div className="dt-responsive-table-wrapper">
<table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                      <tr>
                        <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left' }}>ठेक्का नं</th>
                        <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left' }}>सफल बोलपत्रदाताको नाम तथा ठेगाना</th>
                        <th style={{ padding: '0.65rem 0.85rem', textAlign: 'left' }}>प्यान नं</th>
                        <th style={{ padding: '0.65rem 0.85rem', textAlign: 'right' }}>कबोल रकम (रु. भ्याट सहित)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ padding: '0.75rem 0.85rem', fontWeight: 600 }}>{activeDocTender.procurementNo}</td>
                        <td style={{ padding: '0.75rem 0.85rem', fontWeight: 700, color: '#047857' }}>
                          {activeDocTender.awardedVendorName || activeDocTender.awardedTo || 'हिमचुली-जलजला जे.भी. निर्माण सेवा'}
                        </td>
                        <td style={{ padding: '0.75rem 0.85rem' }}>{activeDocTender.awardedVendorPan || '३०१४८२९१०'}</td>
                        <td style={{ padding: '0.75rem 0.85rem', textAlign: 'right', fontWeight: 700, color: '#1d4ed8' }}>
                          रु. {Number(activeDocTender.contractAmountNPR || activeDocTender.awardedAmount || 29800000).toLocaleString('ne-NP')}
                        </td>
                      </tr>
                    </tbody>
                  </table>
</div>
                </div>
              </div>
            )}

            {selectedDocType === 'loa' && (
              <div>
                <div style={{ margin: '1rem 0' }}>
                  <strong>श्री {activeDocTender.awardedVendorName || activeDocTender.awardedTo || 'सफल निर्माण व्यवसायी'}</strong><br />
                  प्यान/भ्याट नं: {activeDocTender.awardedVendorPan || '३०१४८२९१०'}
                </div>

                <div style={{ textAlign: 'center', margin: '1.5rem 0' }}>
                  <div style={{
                    display: 'inline-block',
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    color: '#166534',
                    fontWeight: 800,
                    fontSize: '1.15rem',
                    padding: '0.4rem 1.5rem',
                    borderRadius: '6px'
                  }}>
                    विषय: बोलपत्र स्वीकृति तथा कार्यसम्पादन जमानत दाखिला सम्बन्धमा (Notice of Acceptance)
                  </div>
                </div>

                <p style={{ lineHeight: 1.8, fontSize: '0.92rem', textAlign: 'justify' }}>
                  तहाँबाट पेश भएको बोलपत्र संकेत नं. <strong>{activeDocTender.procurementNo}</strong>, कार्य: <strong>"{activeDocTender.title}"</strong> को बोलपत्र सार्वजनिक खरिद ऐन, २०६३ को दफा २७ को उपदफा (३) बमोजिम कबोल रकम <strong>रु. {Number(activeDocTender.contractAmountNPR || activeDocTender.awardedAmount || 29800000).toLocaleString('ne-NP')}</strong> मा स्वीकृत भएको हुँदा यो सूचना जारी भएको मितिले १५ (पन्ध्र) दिनभित्र ५% कार्यसम्पादन जमानत (Performance Security) रकम <strong>रु. {Number(activeDocTender.performanceSecurityAmountNPR || Math.round((activeDocTender.contractAmountNPR || 29800000) * 0.05)).toLocaleString('ne-NP')}</strong> दाखिला गरी ठेक्का सम्झौता गर्न उपस्थित हुनुहुन अनुरोध छ।
                </p>
              </div>
            )}

            {selectedDocType === 'contract' && (
              <div>
                <div style={{ textAlign: 'center', margin: '1.5rem 0' }}>
                  <div style={{
                    display: 'inline-block',
                    background: '#f8fafc',
                    border: '2px solid #0f172a',
                    color: '#0f172a',
                    fontWeight: 800,
                    fontSize: '1.25rem',
                    padding: '0.5rem 2rem',
                    borderRadius: '8px'
                  }}>
                    आधिकारिक ठेक्का सम्झौता पत्र (Contract Agreement)
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.4rem' }}>
                    ठेक्का नं: {activeDocTender.procurementNo} · आयोजना: {activeDocTender.title}
                  </div>
                </div>

                <p style={{ lineHeight: 1.8, fontSize: '0.92rem', textAlign: 'justify' }}>
                  यो सम्झौता पत्र आज मिति <strong>{activeDocTender.contractDateBs || '................'}</strong> का दिन एकातर्फ <strong>{lh.palikaName}, {lh.officeTitle}</strong> (जसलाई यसपछि 'कार्यालय' भनिनेछ) र अर्कातर्फ निर्माण व्यवसायी <strong>श्री {activeDocTender.awardedVendorName || activeDocTender.awardedTo || 'निर्माण सेवा'}</strong> (प्यान नं: {activeDocTender.awardedVendorPan || '—'}) बीच सार्वजनिक खरिद ऐन २०६३ बमोजिम आपसी सहमतिमा सम्पन्न गरिएको छ।
                </p>

                <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', margin: '1rem 0', fontSize: '0.85rem', lineHeight: 1.8 }}>
                  १. सम्झौता कबोल रकम: <strong>रु. {Number(activeDocTender.contractAmountNPR || activeDocTender.awardedAmount || 29800000).toLocaleString('ne-NP')}</strong> (अक्षरेपी: दुई करोड अन्ठानब्बे लाख रुपैयाँ मात्र)<br />
                  २. कार्य सम्पन्न गर्नुपर्ने अन्तिम मिति: <strong>{activeDocTender.completionDateBs || '२०८२/०३/१५'}</strong><br />
                  ३. कार्यसम्पादन जमानत रकम: <strong>रु. {Number(activeDocTender.performanceSecurityAmountNPR || Math.round((activeDocTender.contractAmountNPR || 29800000) * 0.05)).toLocaleString('ne-NP')}</strong> (ग्यारेन्टी नं: BG-2081-089)
                </div>
              </div>
            )}

            {/* Bottom Signatures & Seal */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              marginTop: '4rem',
              paddingTop: '1.5rem',
              borderTop: '1px solid #cbd5e1'
            }}>
              {/* QR Verification */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ display: 'inline-block', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '8px' }}>
                  <QrCode size={64} color="#0f172a" />
                </div>
                <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '0.25rem' }}>
                  e-GP डिजिटल प्रमाणीकरण कोड<br />
                  {activeDocTender.procurementNo}
                </div>
              </div>

              {/* Engineer */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ borderBottom: '1px dashed #000', width: '160px', marginBottom: '0.4rem' }}></div>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>शाखा प्रमुख / प्राविधिक</div>
                <div style={{ fontSize: '0.75rem', color: '#475569' }}>खरिद तथा योजना शाखा</div>
              </div>

              {/* CAO */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ borderBottom: '1px dashed #000', width: '160px', marginBottom: '0.4rem' }}></div>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>प्रमुख प्रशासकीय अधिकृत</div>
                <div style={{ fontSize: '0.75rem', color: '#475569' }}>{lh.palikaName}</div>
              </div>
            </div>
          </CentralDocumentSheet>
          </div>
          )}
        </div>
      )}

      {/* TAB 4: EXECUTION & RUNNING BILLS */}
      {activeTab === 'execution' && (
        <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>चालू ठेक्का सम्झौता तथा रनिङ बिल भुक्तानी अभिलेख</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: '0.25rem 0 1.25rem 0' }}>
            भौतिक तथा वित्तीय प्रगति अनुगमन (Milestone Progress Tracker)
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
            {tenders.filter(t => t.runningBills && t.runningBills.length > 0).map((t) => {
              const est = t.estimatedAmountNPR || t.estimatedAmount || 0;
              const awd = t.contractAmountNPR || t.awardedAmount || 0;
              const totalDisbursed = t.runningBills?.reduce((sum, b) => sum + (b.amount || 0), 0) || 0;
              const maxPhysical = Math.max(...(t.runningBills?.map(b => b.physicalProgressPct) || [0]));

              return (
                <div key={t.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '1.25rem', background: '#f8fafc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.75rem', color: '#1d4ed8', fontWeight: 700 }}>{t.procurementNo}</span>
                    <span style={{ fontSize: '0.72rem', background: '#dcfce7', color: '#166534', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 700 }}>
                      चालू सम्झौता
                    </span>
                  </div>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', margin: '0 0 0.5rem 0', lineHeight: 1.35 }}>
                    {t.title}
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: '#047857', fontWeight: 600, marginBottom: '0.75rem' }}>
                    निर्माण व्यवसायी: {t.awardedVendorName || t.awardedTo}
                  </div>

                  {/* Progress Bar */}
                  <div style={{ marginBottom: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b', marginBottom: '0.35rem' }}>
                      <span>भौतिक प्रगति: <strong>{maxPhysical}%</strong></span>
                      <span>वित्तीय भुक्तानी: <strong>{Math.round((totalDisbursed / awd) * 100)}%</strong></span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${maxPhysical}%`, height: '100%', background: '#10b981', borderRadius: '4px' }}></div>
                    </div>
                  </div>

                  {/* Financial Advances & Retentions */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
                    <div style={{ background: '#fef3c7', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #fde68a' }}>
                      <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 600 }}>पेश्की (Mobilization) 20%</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#92400e' }}>रु. {Number(awd * 0.20).toLocaleString('ne-NP')}</div>
                    </div>
                    <div style={{ background: '#e0e7ff', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #c7d2fe' }}>
                      <div style={{ fontSize: '0.7rem', color: '#3730a3', fontWeight: 600 }}>धरौटी (Retention) 5%</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#312e81' }}>रु. {Number(awd * 0.05).toLocaleString('ne-NP')}</div>
                    </div>
                  </div>

                  {/* Running Bills List */}
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.4rem' }}>
                    भुक्तानी भएका रनिङ बिलहरू:
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {t.runningBills?.map((b, bi) => (
                      <div key={bi} style={{ display: 'flex', justifyContent: 'space-between', background: '#fff', padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.78rem' }}>
                        <div>
                          <strong>{b.billNo}</strong> ({b.paymentDate})
                          <div style={{ color: '#64748b', fontSize: '0.72rem' }}>{b.remarks}</div>
                        </div>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          रु. {Number(b.amount).toLocaleString('ne-NP')}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => toast('नक्सा मोड्युल खुल्दैछ...')}
                    style={{ marginTop: '1rem', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.6rem', background: '#fff', color: '#4f46e5', border: '1px solid #c7d2fe', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
                  >
                    <MapPin size={16} /> डिजिटल नक्सामा हेर्नुहोस्
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: GRIEVANCE & PRE-BID QUERIES */}
      {activeTab === 'grievance' && (
        <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>ठेकेदारका प्रश्न तथा गुनासो व्यवस्थापन</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', margin: '0.25rem 0 1.25rem 0' }}>
            Pre-bid Queries & Clarifications
          </h2>
          
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1.25rem', background: '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1d4ed8' }}>IFB No: TH/NCB/01/2081/82</span>
                <span style={{ fontSize: '0.75rem', background: '#fef9c3', color: '#854d0e', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>Unanswered</span>
              </div>
              <div style={{ fontSize: '0.9rem', color: '#334155', marginBottom: '1rem' }}>
                <strong>Question:</strong> "Is joint venture (JV) permitted for this contract? The BOQ mentions it but the BID data sheet is unclear."<br/>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>- From: ABC Construction Pvt. Ltd. (Yesterday)</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input type="text" placeholder="Type clarification (Addendum)..." style={{ flex: 1, padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                <button onClick={() => toast.success('Clarification Published via e-GP API!')} style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}>Publish Reply</button>
              </div>
            </div>
            
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '1.25rem', background: '#fff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1d4ed8' }}>IFB No: TH/NCB/02/2081/82</span>
                <span style={{ fontSize: '0.75rem', background: '#dcfce7', color: '#166534', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>Answered / Resolved</span>
              </div>
              <div style={{ fontSize: '0.9rem', color: '#334155', marginBottom: '0.5rem' }}>
                <strong>Question:</strong> "Regarding the road specification, does the bitumen grade need to be VG-30?"<br/>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>- From: XYZ Builders (3 days ago)</span>
              </div>
              <div style={{ background: '#f0fdfa', padding: '0.75rem', borderRadius: '6px', borderLeft: '3px solid #0d9488', fontSize: '0.85rem', color: '#0f766e' }}>
                <strong> पालिकाको जवाफ (Clarification):</strong> "Yes, VG-30 is mandatory as per the amended BOQ Section IV."
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
