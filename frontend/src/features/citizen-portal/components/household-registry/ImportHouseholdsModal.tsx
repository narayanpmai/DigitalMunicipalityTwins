import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  CheckCircle,
  Download,
  FileSpreadsheet,
  Link as LinkIcon,
  RefreshCw,
  UploadCloud,
  X,
} from 'lucide-react';
import { demographicsApi } from '../../../../api/demographics';
import {
  downloadHouseholdExcelTemplate,
  parseHouseholdExcelFile,
  type ParsedHouseholdSummary,
} from '../../utils/householdExcelUtils';

interface ImportHouseholdsModalProps {
  onClose: () => void;
}

const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1sNW6tysu4ZtNsf6-wzAd43J6g46hXsNL/edit?usp=sharing';

/**
 * Modal for importing household registry data via Google Sheets URL or Excel/CSV upload.
 */
export const ImportHouseholdsModal: React.FC<ImportHouseholdsModalProps> = ({ onClose }) => {
  const queryClient = useQueryClient();
  const [importSheetUrl, setImportSheetUrl] = useState(DEFAULT_SHEET_URL);
  const [importTab, setImportTab] = useState<'link' | 'file'>('link');
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [excelPreview, setExcelPreview] = useState<ParsedHouseholdSummary | null>(null);
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const [replaceExistingData, setReplaceExistingData] = useState(true);

  const invalidateHouseholdQueries = (includeSummary = false) => {
    queryClient.invalidateQueries({ queryKey: ['demographics-households'] });
    queryClient.invalidateQueries({ queryKey: ['demographics-households-map-points'] });
    if (includeSummary) {
      queryClient.invalidateQueries({ queryKey: ['demographics-summary'] });
    }
  };

  const handleImportGoogleSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importSheetUrl.trim()) return;
    setImportLoading(true);
    setImportError('');
    setImportSuccess('');
    try {
      const res = await demographicsApi.importGoogleSheet(importSheetUrl.trim());
      setImportSuccess(
        `सफलतापूर्वक ${res.count || 'डाटा'} घरधुरी आयात गरियो! लगत तालिका अद्यावधिक भयो।`,
      );
      invalidateHouseholdQueries();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'डाटा आयात गर्न सकिएन।';
      setImportError(msg);
    } finally {
      setImportLoading(false);
    }
  };

  const handleUploadCsvFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      toast.error('कृपया पहिले CSV वा Excel फाइल चयन गर्नुहोस्।');
      return;
    }
    setImportLoading(true);
    setImportError('');
    setImportSuccess('');
    try {
      let resMsg = '';
      const lowerName = uploadFile.name.toLowerCase();
      if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xlsm')) {
        const res = await demographicsApi.importExcelWorkbook(uploadFile);
        resMsg = `सफलतापूर्वक ${res.matchedHouseholds + res.createdHouseholds} घरधुरी र ${res.membersAttached} परिवार सदस्य विवरण सिङ्क गरियो!`;
      } else {
        const res = await demographicsApi.uploadSurvey(uploadFile);
        resMsg = `सफलतापूर्वक ${res.count || 'डाटा'} घरधुरी फाइलबाट आयात गरियो!`;
      }
      setImportSuccess(resMsg);
      invalidateHouseholdQueries();
      queryClient.invalidateQueries({ queryKey: ['demographics-lg-stats'] });
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'फाइल अपलोड असफल भयो।';
      setImportError(msg);
    } finally {
      setImportLoading(false);
    }
  };

  const handleFileChange = async (file: File) => {
    setUploadFile(file);
    setImportError('');
    setImportSuccess('');
    setIsParsingExcel(true);
    try {
      const summary = await parseHouseholdExcelFile(file);
      setExcelPreview(summary);
    } catch (err: any) {
      setImportError(err.message || 'फाइल पढ्न सकिएन।');
      setExcelPreview(null);
    } finally {
      setIsParsingExcel(false);
    }
  };

  const handleImportParsedExcel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!excelPreview || excelPreview.validRows.length === 0) {
      toast.error('कृपया पहिले मान्य एक्सेल वा CSV फाइल चयन गर्नुहोस्।');
      return;
    }
    setImportLoading(true);
    setImportError('');
    setImportSuccess('');
    try {
      const res = await demographicsApi.bulkImportHouseholds(
        excelPreview.validRows,
        replaceExistingData,
      );
      setImportSuccess(res.message || `सफलतापूर्वक ${res.count} घरधुरी लगत आयात गरियो!`);
      setUploadFile(null);
      setExcelPreview(null);
      invalidateHouseholdQueries(true);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'डाटा आयात असफल भयो।';
      setImportError(msg);
    } finally {
      setImportLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1050,
        padding: '1rem',
        backdropFilter: 'blur(4px)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#2460B9',
          border: '1px solid #3B76CC',
          borderRadius: '16px',
          maxWidth: '680px',
          width: '100%',
          maxHeight: '90vh',
          overflowY: 'auto',
          color: '#ffffff',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid #3B76CC',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'linear-gradient(90deg, #2460B9, #19478C)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileSpreadsheet size={20} color="#10b981" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#ffffff' }}>
                गुगल शिट तथा एक्सेलबाट घरधुरी डाटा आयात (Import Households)
              </h3>
              <p style={{ margin: 0, fontSize: '0.76rem', color: '#94a3b8' }}>
                गुगल शिट लिङ्क वा डाउनलोड गरिएको CSV / Excel फाइलबाट लगत तालिकामा सिधै डाटा भर्नुहोस्
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#3B76CC',
              border: 'none',
              color: '#e2e8f0',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '1.5rem' }}>
          {/* Tab Selector */}
          <div
            style={{
              display: 'flex',
              backgroundColor: '#19478C',
              padding: '4px',
              borderRadius: '8px',
              marginBottom: '1.25rem',
              gap: '4px',
              border: '1px solid #3B76CC',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setImportTab('link');
                setImportError('');
                setImportSuccess('');
              }}
              style={{
                flex: 1,
                padding: '0.55rem',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.84rem',
                fontWeight: 600,
                backgroundColor: importTab === 'link' ? '#0284c7' : 'transparent',
                color: importTab === 'link' ? '#ffffff' : '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                transition: 'all 0.2s',
              }}
            >
              <LinkIcon size={14} /> १. Google Sheet लिङ्क मार्फत
            </button>
            <button
              type="button"
              onClick={() => {
                setImportTab('file');
                setImportError('');
                setImportSuccess('');
              }}
              style={{
                flex: 1,
                padding: '0.55rem',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.84rem',
                fontWeight: 600,
                backgroundColor: importTab === 'file' ? '#10b981' : 'transparent',
                color: importTab === 'file' ? '#ffffff' : '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                transition: 'all 0.2s',
              }}
            >
              <UploadCloud size={14} /> २. CSV / Excel फाइल सिधै अपलोड
            </button>
          </div>

          {/* Status Alerts */}
          {importError && (
            <div
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid #ef4444',
                borderRadius: '8px',
                padding: '0.85rem',
                marginBottom: '1.25rem',
                color: '#fca5a5',
                fontSize: '0.82rem',
                lineHeight: 1.5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <AlertTriangle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>सूचना / त्रुटि:</strong>
                  <div style={{ marginTop: '0.2rem' }}>{importError}</div>
                </div>
              </div>
            </div>
          )}

          {importSuccess && (
            <div
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid #10b981',
                borderRadius: '8px',
                padding: '0.85rem',
                marginBottom: '1.25rem',
                color: '#6ee7b7',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <CheckCircle size={18} color="#10b981" />
              <span>{importSuccess}</span>
            </div>
          )}

          {/* TAB 1: GOOGLE SHEET LINK */}
          {importTab === 'link' && (
            <form onSubmit={handleImportGoogleSheet} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: '#94a3b8', fontWeight: 600, marginBottom: '0.4rem' }}>
                  Google Spreadsheet लिङ्क (URL) *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                  value={importSheetUrl}
                  onChange={(e) => setImportSheetUrl(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    backgroundColor: '#19478C',
                    border: '1px solid #5B8EE0',
                    borderRadius: '8px',
                    color: '#ffffff',
                    fontSize: '0.85rem',
                  }}
                />
              </div>

              <div
                style={{
                  backgroundColor: '#19478C',
                  border: '1px solid #3B76CC',
                  borderRadius: '8px',
                  padding: '0.85rem',
                  fontSize: '0.78rem',
                  color: '#cbd5e1',
                  lineHeight: 1.6,
                }}
              >
                <strong style={{ color: '#38bdf8' }}>💡 गुगल शिट लिङ्कबाट सिधै डाटा तान्न के गर्नुपर्छ?</strong>
                <ol style={{ margin: '0.4rem 0 0 1.2rem', padding: 0 }}>
                  <li>गुगल शिटमा जानुहोस् र माथि दायाँ कुनामा रहेको निलो <strong>"Share" (सेयर)</strong> बटन थिच्नुहोस्।</li>
                  <li>General access मा <strong>"Anyone with the link" (लिङ्क भएका जोकोही)</strong> र भुमिकामा <strong>"Viewer"</strong> छनोट गरी सुरक्षित गर्नुहोस्।</li>
                  <li>अनि यहाँ भएको <strong>"डाटा तान्नुहोस्"</strong> बटन थिच्नुहोस्।</li>
                </ol>
                <div style={{ marginTop: '0.5rem', color: '#94a3b8', borderTop: '1px dashed #3B76CC', paddingTop: '0.4rem' }}>
                  यदि गुगल ड्राइभ संस्थागत वा व्यक्तिगत सेक्युरिटीले गर्दा लक छ भने, <strong>"ट्याब २"</strong> बाट CSV डाउनलोड गरी सिधै अपलोड गर्न सकिन्छ।
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    padding: '0.55rem 1.1rem',
                    backgroundColor: '#3B76CC',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  बन्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={importLoading}
                  style={{
                    padding: '0.55rem 1.5rem',
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: importLoading ? 'wait' : 'pointer',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <RefreshCw size={15} className={importLoading ? 'animate-spin' : ''} />
                  <span>{importLoading ? 'डाटा तानिँदैछ...' : '🔗 गुगल शिटबाट डाटा तान्नुहोस्'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: FILE UPLOAD (EXCEL / CSV) */}
          {importTab === 'file' && (
            <form onSubmit={excelPreview ? handleImportParsedExcel : handleUploadCsvFile} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              {/* Official Excel Template Download Banner */}
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.18), rgba(15, 23, 42, 0.6))',
                  border: '1.5px solid #0284c7',
                  borderRadius: '12px',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      backgroundColor: 'rgba(2, 132, 199, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <FileSpreadsheet size={24} color="#38bdf8" />
                  </div>
                  <div>
                    <strong style={{ color: '#ffffff', fontSize: '0.92rem', display: 'block' }}>
                      आधिकारिक नमुना एक्सेल ढाँचा (Excel Master Template)
                    </strong>
                    <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.76rem', color: '#94a3b8', lineHeight: 1.4 }}>
                      प्रणाली अनुकूल १८ वटा स्तम्भहरू, १-८ वडाका नमुना उदाहरण तथा स्पष्ट निर्देशन भएको .xlsx फाइल
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={downloadHouseholdExcelTemplate}
                  style={{
                    backgroundColor: '#0284c7',
                    color: '#ffffff',
                    border: 'none',
                    padding: '0.55rem 1.2rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 2px 10px rgba(2, 132, 199, 0.3)',
                  }}
                >
                  <Download size={16} /> नमुना ढाँचा डाउनलोड (.xlsx)
                </button>
              </div>

              {/* File Dropzone */}
              <div
                style={{
                  border: '2px dashed #5B8EE0',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  textAlign: 'center',
                  backgroundColor: '#19478C',
                  position: 'relative',
                }}
              >
                <UploadCloud size={40} color="#10b981" style={{ margin: '0 auto 0.5rem' }} />
                <label style={{ display: 'block', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.3rem', color: '#ffffff', cursor: 'pointer' }}>
                  {uploadFile ? uploadFile.name : 'भरिएको Excel (.xlsx) वा CSV फाइल चयन गर्नुहोस्'}
                </label>
                <p style={{ margin: 0, fontSize: '0.76rem', color: '#94a3b8' }}>
                  अधिकतम ३० MB (नेपाली स्तम्भहरू स्वतः पहिचान भई तालिकामा म्याप हुन्छन्)
                </p>
                <input
                  type="file"
                  accept=".csv, .txt, .xlsx, .xls"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileChange(e.target.files[0]);
                    }
                  }}
                  style={{ marginTop: '0.85rem', fontSize: '0.82rem', color: '#cbd5e1' }}
                />
                {isParsingExcel && (
                  <div style={{ marginTop: '0.75rem', color: '#38bdf8', fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>एक्सेल फाइल पढिँदैछ र प्रमाणीकरण गरिँदैछ...</span>
                  </div>
                )}
              </div>

              {/* Parsed Live Verification Preview Summary */}
              {excelPreview && (
                <div
                  style={{
                    backgroundColor: '#0b1329',
                    border: '1.5px solid #10b981',
                    borderRadius: '12px',
                    padding: '1rem 1.25rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle size={18} color="#10b981" />
                      <strong style={{ color: '#10b981', fontSize: '0.92rem' }}>
                        फाइल प्रमाणीकरण सफल: {excelPreview.totalCount} घरधुरी फेला पर्यो
                      </strong>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                      (तालिकामा आयातका लागि तयार)
                    </span>
                  </div>

                  {/* Ward Distribution Breakdown */}
                  <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '0.6rem' }}>
                    <strong>वडागत वितरण (Ward Breakdown):</strong>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.85rem' }}>
                    {Object.entries(excelPreview.wardBreakdown).map(([ward, cnt]) => (
                      <span
                        key={ward}
                        style={{
                          backgroundColor: cnt > 0 ? 'rgba(56, 189, 248, 0.18)' : '#2460B9',
                          border: `1px solid ${cnt > 0 ? '#38bdf8' : '#3B76CC'}`,
                          color: cnt > 0 ? '#38bdf8' : '#64748b',
                          fontSize: '0.74rem',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontWeight: cnt > 0 ? 700 : 400,
                        }}
                      >
                        वडा {ward}: {cnt} घर
                      </span>
                    ))}
                  </div>

                  {/* First 3 Rows Preview */}
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginBottom: '0.4rem' }}>
                    नमुना विवरण (पहिलो केही घरधुरीहरू):
                  </div>
                  <div style={{ maxHeight: '110px', overflowY: 'auto', border: '1px solid #2460B9', borderRadius: '6px', backgroundColor: '#19478C' }}>
                    <div className="dt-responsive-table-wrapper">
                      <table style={{ width: '100%', fontSize: '0.74rem', borderCollapse: 'collapse', color: '#cbd5e1' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #3B76CC', color: '#94a3b8', textAlign: 'left' }}>
                            <th style={{ padding: '4px 8px' }}>वडा</th>
                            <th style={{ padding: '4px 8px' }}>घरधुरी नं</th>
                            <th style={{ padding: '4px 8px' }}>घरमूलीको नाम</th>
                            <th style={{ padding: '4px 8px' }}>टोल</th>
                            <th style={{ padding: '4px 8px' }}>परिवार</th>
                            <th style={{ padding: '4px 8px' }}>जोखिम</th>
                          </tr>
                        </thead>
                        <tbody>
                          {excelPreview.samplePreview.map((sr, sidx) => (
                            <tr key={sidx} style={{ borderBottom: '1px solid #1e293b' }}>
                              <td style={{ padding: '4px 8px' }}>{sr.wardNumber}</td>
                              <td style={{ padding: '4px 8px', color: '#38bdf8' }}>{sr.matrixHouseNo || '—'}</td>
                              <td style={{ padding: '4px 8px', fontWeight: 600 }}>{sr.householdName}</td>
                              <td style={{ padding: '4px 8px' }}>{sr.tole || '—'}</td>
                              <td style={{ padding: '4px 8px' }}>{sr.familySize} जना</td>
                              <td style={{ padding: '4px 8px' }}>{sr.riskLevel}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Clean and Replace Option */}
              <div
                style={{
                  backgroundColor: replaceExistingData ? 'rgba(239, 68, 68, 0.1)' : '#19478C',
                  border: `1.5px solid ${replaceExistingData ? '#ef4444' : '#3B76CC'}`,
                  borderRadius: '10px',
                  padding: '0.95rem 1.1rem',
                  transition: 'all 0.2s',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={replaceExistingData}
                    onChange={(e) => setReplaceExistingData(e.target.checked)}
                    style={{ width: '18px', height: '18px', marginTop: '2px', accentColor: '#ef4444' }}
                  />
                  <div>
                    <strong style={{ color: replaceExistingData ? '#fca5a5' : '#ffffff', fontSize: '0.88rem' }}>
                      पहिले अपलोड गरिएको सम्पूर्ण पुरानो डाटा हटाएर नयाँ मात्र राख्ने (Clean & Replace All)
                    </strong>
                    <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.76rem', color: '#94a3b8', lineHeight: 1.5 }}>
                      {replaceExistingData
                        ? '✅ सिफारिस गरिएको: डेटाबेसमा भएका पुराना गलत ढाँचाका सम्पूर्ण रेकर्डहरू पूर्ण रूपमा मेटिनेछन् र यो फाइलको नयाँ आधिकारिक डाटा मात्र सुरक्षित हुनेछ।'
                        : '⚠️ पुरानो डाटा यथावत रहनेछ र यो फाइलको डाटा थप (Append) मात्र हुनेछ।'}
                    </p>
                  </div>
                </label>
              </div>

              {/* Submit / Cancel Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    padding: '0.55rem 1.2rem',
                    backgroundColor: '#3B76CC',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  बन्द गर्नुहोस्
                </button>
                <button
                  type="submit"
                  disabled={importLoading || (!uploadFile && !excelPreview)}
                  style={{
                    padding: '0.55rem 1.6rem',
                    backgroundColor: uploadFile || excelPreview ? '#10b981' : '#475569',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: importLoading ? 'wait' : uploadFile || excelPreview ? 'pointer' : 'not-allowed',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    boxShadow: '0 2px 10px rgba(16, 185, 129, 0.3)',
                  }}
                >
                  <UploadCloud size={16} className={importLoading ? 'animate-spin' : ''} />
                  <span>{importLoading ? 'डाटा आयात गरिँदैछ...' : '📤 डाटा सुरक्षित रूपमा आयात गर्नुहोस्'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
