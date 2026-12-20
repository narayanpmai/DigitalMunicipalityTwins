import React from 'react';
import { Printer, QrCode, X } from 'lucide-react';
import {
  CentralDocumentSheet,
  printElement,
  type useLetterheadConfig,
} from '../../../components/common/CentralLetterhead';
import type { BuildingPermitPrintableDoc } from './BuildingPermitModals';

export interface BuildingPermitPrintModalProps {
  lh: ReturnType<typeof useLetterheadConfig>;
  printableDoc: BuildingPermitPrintableDoc | null;
  setPrintableDoc: React.Dispatch<React.SetStateAction<BuildingPermitPrintableDoc | null>>;
}

export const BuildingPermitPrintModal: React.FC<BuildingPermitPrintModalProps> = ({
  lh,
  printableDoc,
  setPrintableDoc,
}) => {
  if (!printableDoc) return null;
  return (
    <>
      {/* ── MODAL: ७ वटा आधिकारिक प्रिन्ट कागजातहरू (Official Printable Docs) ─ */}
      {printableDoc && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1.25rem',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '750px',
              maxHeight: '92vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
              padding: '2rem',
            }}
          >
            {/* Print Header Controls */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                  onClick={() => setPrintableDoc({ ...printableDoc, type: 'dpc' })}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: printableDoc.type === 'dpc' ? '#312e81' : '#f8fafc',
                    color: printableDoc.type === 'dpc' ? '#ffffff' : '#334155',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  १. DPC इजाजत (प्रथम चरण)
                </button>
                <button
                  onClick={() => setPrintableDoc({ ...printableDoc, type: 'superstructure' })}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #bfdbfe',
                    background: printableDoc.type === 'superstructure' ? '#1d4ed8' : '#eff6ff',
                    color: printableDoc.type === 'superstructure' ? '#ffffff' : '#1d4ed8',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  २. सुपरस्ट्रक्चर (दोस्रो चरण)
                </button>
                <button
                  onClick={() => setPrintableDoc({ ...printableDoc, type: 'partial_completion' })}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #fde68a',
                    background: printableDoc.type === 'partial_completion' ? '#b45309' : '#fffbeb',
                    color: printableDoc.type === 'partial_completion' ? '#ffffff' : '#b45309',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ३. आंशिक सम्पन्न (Partial BCC)
                </button>
                <button
                  onClick={() => setPrintableDoc({ ...printableDoc, type: 'completion' })}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #86efac',
                    background: printableDoc.type === 'completion' ? '#15803d' : '#f0fdf4',
                    color: printableDoc.type === 'completion' ? '#ffffff' : '#15803d',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ४. पूर्ण निर्माण सम्पन्न (Final BCC)
                </button>
                <button
                  onClick={() => setPrintableDoc({ ...printableDoc, type: 'permanent' })}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: printableDoc.type === 'permanent' ? '#312e81' : '#f8fafc',
                    color: printableDoc.type === 'permanent' ? '#ffffff' : '#334155',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ५. स्थायी नक्सा पास
                </button>
                <button
                  onClick={() => setPrintableDoc({ ...printableDoc, type: 'storey_addition' })}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: printableDoc.type === 'storey_addition' ? '#312e81' : '#f8fafc',
                    color: printableDoc.type === 'storey_addition' ? '#ffffff' : '#334155',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ६. तला थप
                </button>
                <button
                  onClick={() => setPrintableDoc({ ...printableDoc, type: 'notice' })}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: printableDoc.type === 'notice' ? '#312e81' : '#f8fafc',
                    color: printableDoc.type === 'notice' ? '#ffffff' : '#334155',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ७. १५ दिने सूचना
                </button>
                <button
                  onClick={() => setPrintableDoc({ ...printableDoc, type: 'sarjamin' })}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: printableDoc.type === 'sarjamin' ? '#312e81' : '#f8fafc',
                    color: printableDoc.type === 'sarjamin' ? '#ffffff' : '#334155',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ८. सर्जमिन
                </button>
                <button
                  onClick={() => setPrintableDoc({ ...printableDoc, type: 'receipt' })}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    background: printableDoc.type === 'receipt' ? '#312e81' : '#f8fafc',
                    color: printableDoc.type === 'receipt' ? '#ffffff' : '#334155',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ९. रसिद
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => printElement('printable-certificate-sheet', 'A4')}
                  style={{
                    padding: '0.45rem 1rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#10b981',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <Printer size={15} /> प्रिन्ट गर्नुहोस्
                </button>
                <button onClick={() => setPrintableDoc(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                  <X size={22} />
                </button>
              </div>
            </div>

            {/* Printable Document Sheet — Dynamic Central Letterhead */}
            <CentralDocumentSheet
              id="printable-certificate-sheet"
              branchTitle="भवन निर्माण तथा सहरी विकास शाखा (e-BPS Unit)"
              patraSankhya={lh.activeFiscalYear}
              chalaniNo={printableDoc.permit.applicationNo}
              dateBs={printableDoc.permit.applicationDateBs || ''}
              showHeader={true}
              showFooter={true}
              showWatermark={true}
              showNepalSambat={true}
              style={{
                border: '2px solid #312e81',
                borderRadius: '12px',
                lineHeight: 1.6,
                margin: '0 auto',
              }}
            >
              {/* Title based on document type */}
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '1.15rem',
                    fontWeight: 900,
                    color: '#1e1b4b',
                    padding: '4px 16px',
                    borderBottom: '2px solid #312e81',
                  }}
                >
                  {printableDoc.type === 'dpc' && 'भवन निर्माण अस्थायी प्रथम चरण (DPC) अनुमति पत्र'}
                  {printableDoc.type === 'superstructure' && 'भवन निर्माण दोस्रो चरण (Super Structure को इजाजत पत्र)'}
                  {printableDoc.type === 'partial_completion' && 'आंशिक भवन निर्माण सम्पन्न प्रमाणपत्र (Partial Building Completion Certificate)'}
                  {printableDoc.type === 'permanent' && 'स्थायी घर-नक्सा पास प्रमाणपत्र (Permanent Building Permit)'}
                  {printableDoc.type === 'storey_addition' && 'सुपरस्ट्रक्चर तथा तला थप स्वीकृति पत्र (Storey Addition Permit)'}
                  {printableDoc.type === 'completion' && 'भवन निर्माण सम्पन्न प्रमाणपत्र (Building Completion Certificate)'}
                  {printableDoc.type === 'receipt' && 'घर-नक्सा पास दस्तुर आधिकारिक राजस्व रसिद'}
                  {printableDoc.type === 'notice' && '१५ दिने सार्वजनिक सूचना पत्र (15-Day Public Notice to Neighbors)'}
                  {printableDoc.type === 'sarjamin' && 'स्थलगत सर्जमिन मुचुल्का फारम (Boundary Verification Deed)'}
                </span>
              </div>

              {/* Body Text */}
              <div style={{ fontSize: '0.88rem', color: '#1e293b', textAlign: 'justify', marginBottom: '1.5rem' }}>
                {printableDoc.type === 'completion' && (
                  <p>
                    स्थानीय सरकार सञ्चालन ऐन २०७४ को दफा ३५ तथा नेपाल राष्ट्रिय भवन संहिता (NBC 105:2020) बमोजिम यस पाँचपोखरी थाङपाल गाउँपालिका वडा नं. <strong>{printableDoc.permit.wardNumber}</strong>, टोल <strong>{printableDoc.permit.toleAddress || '-'}</strong> स्थित कित्ता नं. <strong>{printableDoc.permit.kittaNo}</strong> मा जग्गाधनी श्री <strong>{printableDoc.permit.landOwnerName}</strong> ले निर्माण गर्नुभएको <strong>{printableDoc.permit.totalFloors}</strong> तलाको <strong>{printableDoc.permit.usageType}</strong> भवन स्थलगत प्राविधिक जाँच गर्दा स्वीकृत नक्सा तथा भवन संहिताको भूकम्प प्रतिरोधी मापदण्ड पूर्ण पालना गरी निर्माण सम्पन्न भएको पाइएकाले यो <strong>निर्माण सम्पन्न प्रमाणपत्र (Certificate No: {printableDoc.permit.certificateNo || 'BCC-2081-001'})</strong> जारी गरिएको छ।
                  </p>
                )}

                {/* मार्गदर्शन २०८२: आंशिक निर्माण सम्पन्नको प्रमाण पत्र */}
                {printableDoc.type === 'partial_completion' && (
                  <div>
                    <p>
                      भवन निर्माण मार्गदर्शन, २०८२ को परिच्छेद ५ तथा स्थानीय सरकार सञ्चालन ऐन, २०७४ को दफा ३५ बमोजिम यस पाँचपोखरी थाङपाल गाउँपालिका वडा नं. <strong>{printableDoc.permit.wardNumber}</strong> स्थित कित्ता नं. <strong>{printableDoc.permit.kittaNo}</strong> मा जग्गाधनी श्री <strong>{printableDoc.permit.landOwnerName}</strong> ले स्वीकृत दरखास्त नं. <strong>{printableDoc.permit.applicationNo}</strong> बमोजिम निर्माण गरिरहेको कुल <strong>{printableDoc.permit.totalFloors}</strong> तलाको भवनमध्ये हाल <strong>{printableDoc.permit.partialCompletionDetails?.completedFloors || 1.0} तला</strong> (प्लिन्थ एरिया: <strong>{printableDoc.permit.partialCompletionDetails?.completedPlinthSqFt || printableDoc.permit.plinthAreaSqFt} वर्गफिट</strong>) को निर्माण कार्य प्राविधिक मापदण्ड अनुरुप सम्पन्न भई तत्काल <strong>{printableDoc.permit.partialCompletionDetails?.allowedUsage || 'बसोबास तथा पसल'}</strong> प्रयोजनका लागि सुरक्षित पाइएकाले यो <strong>आंशिक भवन निर्माण सम्पन्न प्रमाणपत्र (Partial Completion Certificate No: {printableDoc.permit.partialCompletionDetails?.certificateNo || `PBCC-2081-0${printableDoc.permit.wardNumber}4`})</strong> जारी गरिएको छ।
                    </p>
                    <div style={{ background: '#fffbeb', padding: '0.85rem', borderRadius: '8px', border: '1px solid #fde68a', marginTop: '0.75rem', fontSize: '0.82rem', color: '#92400e' }}>
                      <div>१. आंशिक स्वीकृत तला: <strong>{printableDoc.permit.partialCompletionDetails?.completedFloors || 1.0} तला</strong> (बाँकी निर्माण गर्नुपर्ने तला: <strong>{printableDoc.permit.partialCompletionDetails?.remainingFloors || ((printableDoc.permit.totalFloors || 2.5) - 1.0)} तला</strong>)</div>
                      <div>२. बाँकी तला निर्माण गरी पूर्ण निर्माण सम्पन्न प्रमाणपत्र लिने अन्तिम म्याद: <strong>{printableDoc.permit.partialCompletionDetails?.validityExpiryDateBs || '२०८३/०६/३०'}</strong></div>
                      <div>३. सिफारिस तथा स्थलगत प्राविधिक: <strong>{printableDoc.permit.partialCompletionDetails?.siteEngineerName || 'इ. सन्तोष खड्का'} ({printableDoc.permit.partialCompletionDetails?.engineerNecNo || 'NEC-CIVIL-18445'})</strong></div>
                      <div>४. वडा सिफारिस पत्र नं: <strong>{printableDoc.permit.partialCompletionDetails?.wardRecommendationNo || `वडा-${printableDoc.permit.wardNumber}-सिफारिस-१४२`}</strong></div>
                    </div>
                  </div>
                )}

                {/* मार्गदर्शन २०८२: दोस्रो चरण (Super Structure को ईजाजत) */}
                {printableDoc.type === 'superstructure' && (
                  <div>
                    <p>
                      नेपाल राष्ट्रिय भवन संहिता (NBC 105:2020) तथा भवन निर्माण मार्गदर्शन, २०८२ बमोजिम यस गाउँपालिका वडा नं. <strong>{printableDoc.permit.wardNumber}</strong> कित्ता नं. <strong>{printableDoc.permit.kittaNo}</strong> मा जग्गाधनी श्री <strong>{printableDoc.permit.landOwnerName}</strong> ले निर्माण गरिरहेको भवनको प्रथम चरण (DPC / प्लिन्थ लेभल) सम्मको निर्माण कार्य स्थलगत नापजाँच गर्दा सडक सेटब्याक ({printableDoc.permit.setbackFrontFt || 5} फिट) तथा सिमाना मापदण्ड पूर्ण पालना भएको प्राविधिक प्रमाणीकरण भएकाले यो <strong>दोस्रो चरण (Super Structure को इजाजत पत्र)</strong> प्रदान गरिएको छ।
                    </p>
                    <div style={{ background: '#eff6ff', padding: '0.85rem', borderRadius: '8px', border: '1px solid #bfdbfe', marginTop: '0.75rem', fontSize: '0.82rem', color: '#1e40af' }}>
                      <div>१. स्वीकृत तला: <strong>{printableDoc.permit.totalFloors} तला (RCC Frame Structure)</strong></div>
                      <div>२. डक्टाइल डिटेलिङ: <strong>{printableDoc.permit.hasStructuralDrawing || 'NBC 105:2020 / NBC 205 Compliance'}</strong></div>
                      <div>३. संरचनात्मक विश्लेषण सफ्टवेयर: <strong>{printableDoc.permit.structuralModelType || 'ETABS (.edb)'}</strong></div>
                      <div>४. सुपरस्ट्रक्चर निर्माण अवधि: इजाजत जारी मितिबाट १ (एक) वर्षभित्र सम्पन्न गर्नुपर्नेछ।</div>
                    </div>
                  </div>
                )}

                {printableDoc.type === 'dpc' && (
                  <p>
                    दरखास्त नं. <strong>{printableDoc.permit.applicationNo}</strong> अनुसार वडा नं. <strong>{printableDoc.permit.wardNumber}</strong> कित्ता नं. <strong>{printableDoc.permit.kittaNo}</strong> मा <strong>{printableDoc.permit.landOwnerName}</strong> लाई स्वीकृत नक्सा तथा सडक सेटब्याक ({printableDoc.permit.setbackFrontFt || 5} फिट) कायम गरी प्लिन्थ (DPC) सम्मको निर्माण कार्य सम्पन्न गर्न ७० (सत्तरी) दिनको म्याद दिई यो <strong>अस्थायी प्रथम चरण निर्माण इजाजत पत्र (DPC Clearance)</strong> प्रदान गरिएको छ। प्लिन्थ निर्माण सम्पन्न भएपछि दोस्रो चरण (सुपर-स्ट्रक्चर) अनुमतिका लागि स्थलगत जाँच गराउनुपर्नेछ।
                  </p>
                )}

                {printableDoc.type === 'permanent' && (
                  <p>
                    यस कार्यालयमा दर्ता भएको घर-नक्सा दरखास्त बमोजिम वडा नं. <strong>{printableDoc.permit.wardNumber}</strong> कित्ता नं. <strong>{printableDoc.permit.kittaNo}</strong> मा <strong>{printableDoc.permit.landOwnerName}</strong> ले पेश गरेको <strong>{printableDoc.permit.totalFloors}</strong> तलाको {printableDoc.permit.structureType} भवनको डिजाइन नेपाल राष्ट्रिय भवन संहिता (NBC 105:2020) अनुरुप प्राविधिक स्क्रूटिनी सम्पन्न भई तोकिएको दस्तुर रु. <strong>{printableDoc.permit.permitFee?.toLocaleString()}</strong> असुल उपर गरी यो <strong>स्थायी घर-नक्सा पास प्रमाणपत्र</strong> जारी गरिएको छ।
                  </p>
                )}

                {printableDoc.type === 'storey_addition' && (
                  <p>
                    स्थानीय सरकार सञ्चालन ऐन २०७४ बमोजिम वडा नं. <strong>{printableDoc.permit.wardNumber}</strong> कित्ता नं. <strong>{printableDoc.permit.kittaNo}</strong> मा <strong>{printableDoc.permit.landOwnerName}</strong> ले पहिले निर्माण भएको जग/प्लिन्थ तथा मौजुदा संरचनामाथि स्ट्रक्चरल इन्जिनियरको स्थायित्व विश्लेषण (Structural Stability Report) बमोजिम थप तला निर्माण गर्न पेश गरेको नक्सा स्वीकृत गरी यो <strong>सुपरस्ट्रक्चर तथा तला थप स्वीकृति पत्र</strong> प्रदान गरिएको छ।
                  </p>
                )}

                {printableDoc.type === 'notice' && (
                  <div>
                    <p>
                      स्थानीय सरकार सञ्चालन ऐन २०७४ को दफा २७ बमोजिम यस गाउँपालिका वडा नं. <strong>{printableDoc.permit.wardNumber}</strong>, कित्ता नं. <strong>{printableDoc.permit.kittaNo}</strong> मा जग्गाधनी <strong>{printableDoc.permit.landOwnerName}</strong> ले <strong>{printableDoc.permit.totalFloors}</strong> तलाको भवन निर्माण गर्न दरखास्त पेश गर्नुभएकोले सो निर्माणबाट तपसिलका चारकिल्लाका साँध-सिमानाका जग्गाधनीहरूको हक, अधिकार वा बाटो-निकासमा कुनै असर पर्ने भए यो सूचना प्रकाशित भएको मितिले <strong>१५ (पन्ध्र) दिनभित्र</strong> सप्रमाण उजुरी दिनुहुन यो सार्वजनिक सूचना जारी गरिएको छ। म्यादभित्र उजुरी नपरे कानुन बमोजिम नक्सा पास हुनेछ।
                    </p>
                    <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginTop: '0.75rem', fontSize: '0.82rem' }}>
                      <strong>तपसिलका चारकिल्ला:</strong> पूर्व: {printableDoc.permit.fourBoundaries?.east || '-'} | पश्चिम: {printableDoc.permit.fourBoundaries?.west || '-'} | उत्तर: {printableDoc.permit.fourBoundaries?.north || '-'} | दक्षिण: {printableDoc.permit.fourBoundaries?.south || '-'}
                    </div>
                  </div>
                )}

                {printableDoc.type === 'sarjamin' && (
                  <div>
                    <p>
                      आज मिति <strong>{printableDoc.permit.sarjaminDateBs || '................'}</strong> गते यस <strong>{lh.palikaName}</strong> वडा नं. <strong>{printableDoc.permit.wardNumber}</strong> स्थित कित्ता नं. <strong>{printableDoc.permit.kittaNo}</strong> को जग्गामा उपस्थित भई प्राविधिक, अमिन तथा चारकिल्लाका साँध-सिमानाका रोहबरमा स्थलगत नापजाँच तथा सर्जमिन मुचुल्का सम्पन्न गरियो।
                    </p>
                    <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginTop: '0.75rem', fontSize: '0.82rem' }}>
                      <div>१. सडकको चौडाइ <strong>{printableDoc.permit.roadWidthFt || 20} फिट</strong> कायम रहेको।</div>
                      <div>२. सडक केन्द्रबाट तोकिएको न्यूनतम <strong>{printableDoc.permit.setbackFrontFt || 5} फिट</strong> सेटब्याक छाडिएको।</div>
                      <div>३. चारकिल्ला साँध-सिमानामा कुनै पनि छिमेकीको विवाद वा मिचाहा नभएको।</div>
                      <div>४. प्रस्तावित भवनको प्लिन्थ DPC निर्माण स्वीकृति दिन सिफारिस गरिएको।</div>
                    </div>
                  </div>
                )}

                {printableDoc.type === 'receipt' && (
                  <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0', margin: '1rem 0' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                      <div>रसिद नं: <strong>{printableDoc.permit.receiptNo}</strong></div>
                      <div>करदाताको नाम: <strong>{printableDoc.permit.landOwnerName}</strong></div>
                      <div>प्लिन्थ क्षेत्रफल: <strong>{printableDoc.permit.plinthAreaSqFt} sq.ft</strong></div>
                      <div>कुल निर्मित क्षेत्रफल: <strong>{printableDoc.permit.totalBuiltAreaSqFt} sq.ft</strong></div>
                      <div>प्रति वर्गफिट दर: <strong>रु. {printableDoc.permit.ratePerSqFt || 10}</strong></div>
                      <div>सेवा शुल्क: <strong>रु. {printableDoc.permit.serviceCharge || 1500}</strong></div>
                      <div style={{ gridColumn: 'span 2', fontSize: '1.05rem', fontWeight: 800, color: '#15803d', marginTop: '6px' }}>
                        कुल भुक्तानी भएको रकम: रु. {printableDoc.permit.permitFee?.toLocaleString('ne-NP')} (अक्षरेपी: {printableDoc.permit.permitFee} रुपैयाँ मात्र)
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Signatures & Dynamic QR Code */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '2.5rem', paddingTop: '1rem' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ border: '1px solid #cbd5e1', padding: '6px', borderRadius: '8px', display: 'inline-block', background: '#f8fafc' }}>
                    <QrCode size={64} color="#312e81" />
                  </div>
                  <div style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '2px' }}>
                    e-BPS Online Verification
                  </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <div style={{ width: '140px', borderBottom: '1px solid #475569', margin: '0 auto 4px' }} />
                  <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>प्राविधिक / इन्जिनियर</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>पालिका इन्जिनियर (प्राविधिक शाखा)</div>
                </div>

                <div style={{ textAlign: 'center' }}>
                  <div style={{ width: '140px', borderBottom: '1px solid #475569', margin: '0 auto 4px' }} />
                  <div style={{ fontSize: '0.8rem', fontWeight: 800 }}>प्रमुख प्रशासकीय अधिकृत</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{lh.palikaName}</div>
                </div>
              </div>
            </CentralDocumentSheet>
          </div>
        </div>
      )}
    </>
  );
};
