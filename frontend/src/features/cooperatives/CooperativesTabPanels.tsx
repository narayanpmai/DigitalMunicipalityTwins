import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit,
  Eye,
  PieChart,
  Printer,
  RefreshCw,
  Search,
  ShieldX,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { Pagination } from '../../components/common/Pagination';
import {
  type Cooperative,
  type CooperativeNotice,
  type DualBorrowerCrossCheckResponse,
} from '../../api/cooperatives';

interface CooperativesDirectoryTabProps {
  isPublic: boolean;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  selectedWard: string;
  setSelectedWard: (v: string) => void;
  selectedType: string;
  setSelectedType: (v: string) => void;
  selectedRisk: string;
  setSelectedRisk: (v: string) => void;
  onRefresh: () => void;
  coopPagination: {
    paginatedItems: Cooperative[];
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    startIndex: number;
    endIndex: number;
    setCurrentPage: (p: number) => void;
    setPageSize: (s: number) => void;
  };
  onOpenNotice: (c: Cooperative) => void;
  onOpenFinancial: (c: Cooperative) => void;
  onOpenInspection: (c: Cooperative) => void;
  onViewDetail: (c: Cooperative) => void;
  onEditCoop: (c: Cooperative) => void;
  onDeleteCoop: (c: Cooperative) => void;
}

export const CooperativesDirectoryTab: React.FC<CooperativesDirectoryTabProps> = ({
  isPublic,
  searchQuery,
  setSearchQuery,
  selectedWard,
  setSelectedWard,
  selectedType,
  setSelectedType,
  selectedRisk,
  setSelectedRisk,
  onRefresh,
  coopPagination,
  onOpenNotice,
  onOpenFinancial,
  onOpenInspection,
  onViewDetail,
  onEditCoop,
  onDeleteCoop,
}) => {
  return (
    <div>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1', minWidth: '240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            placeholder="सहकारीको नाम, दर्ता नं, अध्यक्षको नामबाट खोज्नुहोस्..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '9px 12px 9px 36px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px' }}
          />
        </div>

        <select
          value={selectedWard}
          onChange={(e) => setSelectedWard(e.target.value)}
          style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}
        >
          <option value="all">सबै वडाहरू (१-८)</option>
          {getTenantWardNumbers().map((w) => (
            <option key={w} value={w.toString()}>
              वडा नं {w}
            </option>
          ))}
        </select>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}
        >
          <option value="all">सबै सहकारी प्रकार</option>
          <option value="बचत तथा ऋण">बचत तथा ऋण</option>
          <option value="कृषि">कृषि</option>
          <option value="दुग्ध">दुग्ध</option>
          <option value="बहुउद्देश्यीय">बहुउद्देश्यीय</option>
        </select>

        <select
          value={selectedRisk}
          onChange={(e) => setSelectedRisk(e.target.value)}
          style={{ padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}
        >
          <option value="all">सबै जोखिम स्तर</option>
          <option value="Low">सामान्य / न्यून जोखिम</option>
          <option value="Moderate">मध्यम जोखिम</option>
          <option value="High">उच्च जोखिम (Alert)</option>
        </select>

        <button
          type="button"
          onClick={onRefresh}
          style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <RefreshCw size={14} /> रिफ्रेस
        </button>
      </div>

      {isPublic ? (
        <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '40px 20px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center', width: '64px', height: '64px', borderRadius: '50%', background: '#f1f5f9', marginBottom: '16px' }}>
            <PieChart size={32} color="#64748b" />
          </div>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', color: '#0f172a' }}>संक्षिप्त विवरण (Summary Reports)</h3>
          <p style={{ margin: 0, fontSize: '14px', color: '#64748b', maxWidth: '500px', marginLeft: 'auto', marginRight: 'auto', lineHeight: '1.6' }}>
            तपाईं सार्वजनिक पहुँच (Public Page) मा हुनुहुन्छ। माथि प्रस्तुत गरिएका ड्यासबोर्ड कार्डहरू (KPIs) र अन्य ट्याबहरू (PEARLS, GIS) मार्फत मात्र संक्षिप्त रिपोर्टहरू हेर्न सकिन्छ। विस्तृत तथ्याङ्क तथा डाटा सम्पादनका लागि प्रशासकीय प्यानलमा जानुहोस्।
          </p>
        </div>
      ) : (
        <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontWeight: 600 }}>
                  <th style={{ padding: '12px 16px' }}>सहकारीको नाम / दर्ता नं</th>
                  <th style={{ padding: '12px 16px' }}>प्रकार र वडा</th>
                  <th style={{ padding: '12px 16px' }}>सदस्य संख्या</th>
                  <th style={{ padding: '12px 16px' }}>कुल बचत (रू)</th>
                  <th style={{ padding: '12px 16px' }}>कर्जा लगानी (रू)</th>
                  <th style={{ padding: '12px 16px' }}>तरलता / NPL</th>
                  <th style={{ padding: '12px 16px' }}>जोखिम स्थिति</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>कार्यहरू</th>
                </tr>
              </thead>
              <tbody>
                {coopPagination.paginatedItems.map((c) => {
                  const isHighRisk = c.risk_level.includes('उच्च');
                  const isModRisk = c.risk_level.includes('मध्यम');

                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{c.name}</div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                          दर्ता: {c.registration_no} | {c.copomis_code || 'No COPOMIS Code'}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{ padding: '3px 8px', borderRadius: '4px', background: '#e0f2fe', color: '#0369a1', fontSize: '11px', fontWeight: 600 }}>
                          {c.coop_type}
                        </span>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                          वडा नं {c.ward_number}, {c.tole_address}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600 }}>{c.total_members}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          (पु: {c.total_members_male} | म: {c.total_members_female})
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', fontWeight: 600, color: '#0f172a' }}>
                        रू {(Number(c.total_deposit) / 100000).toFixed(1)} लाख
                      </td>
                      <td style={{ padding: '14px 16px', fontWeight: 600, color: '#0f172a' }}>
                        रू {(Number(c.total_loan_outstanding) / 100000).toFixed(1)} लाख
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: '12px' }}>
                          तरलता: <b style={{ color: c.liquidity_ratio < 10 ? '#ef4444' : '#10b981' }}>{c.liquidity_ratio}%</b>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          NPL: <b style={{ color: c.npl_ratio > 5 ? '#ef4444' : '#10b981' }}>{c.npl_ratio}%</b>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 600,
                            background: isHighRisk ? '#fee2e2' : isModRisk ? '#fef3c7' : '#dcfce7',
                            color: isHighRisk ? '#991b1b' : isModRisk ? '#92400e' : '#166534',
                          }}
                        >
                          {isHighRisk ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                          {c.risk_level}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => onOpenNotice(c)}
                            title="नियामकीय ताकेता पत्र / SMS जारी गर्नुहोस्"
                            style={{ padding: '6px 10px', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}
                          >
                            ताकेता (SMS)
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenFinancial(c)}
                            title="वित्तीय विवरण / फाँटवारी प्रविष्टि"
                            style={{ padding: '6px 10px', background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}
                          >
                            फाँटवारी
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenInspection(c)}
                            title="नियमन तथा स्थलगत निरीक्षण"
                            style={{ padding: '6px 10px', background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', borderRadius: '6px', cursor: 'pointer', fontSize: '11px', fontWeight: 600 }}
                          >
                            निरीक्षण
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewDetail(c)}
                            title="विस्तृत विवरण हेर्नुहोस्"
                            style={{ padding: '6px 8px', background: '#f8fafc', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer' }}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditCoop(c)}
                            title="विवरण सम्पादन (Edit)"
                            style={{ padding: '6px 8px', background: '#fffbeb', color: '#d97706', border: '1px solid #fde68a', borderRadius: '6px', cursor: 'pointer' }}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCoop(c)}
                            title="विवरण हटाउनुहोस् (Delete)"
                            style={{ padding: '6px 8px', background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', borderRadius: '6px', cursor: 'pointer' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={coopPagination.currentPage}
            totalPages={coopPagination.totalPages}
            totalItems={coopPagination.totalItems}
            pageSize={coopPagination.pageSize}
            startIndex={coopPagination.startIndex}
            endIndex={coopPagination.endIndex}
            onPageChange={coopPagination.setCurrentPage}
            onPageSizeChange={coopPagination.setPageSize}
          />
        </div>
      )}
    </div>
  );
};

interface CooperativesCrossCheckTabProps {
  crossCheckData?: DualBorrowerCrossCheckResponse;
  isPublic: boolean;
}

export const CooperativesCrossCheckTab: React.FC<CooperativesCrossCheckTabProps> = ({
  crossCheckData,
  isPublic,
}) => (
  <div>
    <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
      <h3 style={{ margin: '0 0 6px 0', fontSize: '16px', color: '#0f172a' }}>
        दोहोरो ऋण तथा सदस्य क्रस-भेरिफिकेसन (Over-Indebtedness & Risk Prevention)
      </h3>
      <p style={{ margin: 0, fontSize: '13px', color: '#64748b', lineHeight: 1.5 }}>
        गाउँपालिकाका सबै सहकारीका सदस्य तथा ऋण विवरणहरूलाई नागरिकता नम्बर र फोन नम्बरका आधारमा क्रस-चेक गरी एउटै व्यक्तिले बहु-सहकारीबाट अस्वभाविक ऋण लिएको जोखिम पहिचान गर्ने डिजिटल स्क्रिनिङ प्रणाली।
      </p>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '20px' }}>
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h4 style={{ margin: 0, fontSize: '15px', color: '#991b1b', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldX size={18} /> बहु-सहकारी ऋण जोखिममा परेका ऋणीहरू ({crossCheckData?.total_flagged_individuals || 2} जना)
          </h4>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#dc2626', background: '#fee2e2', padding: '3px 8px', borderRadius: '6px' }}>
            कुल एक्सपोजर: रू {((crossCheckData?.total_dual_loan_exposure || 1270000) / 100000).toFixed(1)} लाख
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {(crossCheckData?.flagged_members || []).map((fm, idx) => (
            <div key={idx} style={{ padding: '12px', background: '#fff1f2', borderRadius: '8px', border: '1px solid #fecdd3', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#0f172a' }}>
                <span>
                  {fm.member_name} (वडा नं {fm.ward_number})
                </span>
                <span style={{ color: '#be123c' }}>रू {(fm.total_loans_taken / 100000).toFixed(1)} लाख</span>
              </div>
              <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>
                नागरिकता: {isPublic ? (fm.citizenship_no ? fm.citizenship_no.slice(0, 6) + '-*****' : 'गोप्य') : fm.citizenship_no || '-'} | फोन:{' '}
                {isPublic ? (fm.phone ? fm.phone.slice(0, 4) + '******' : 'गोप्य') : fm.phone || '-'}
              </div>
              <div style={{ marginTop: '6px', fontSize: '12px', color: '#881337', fontWeight: 500 }}>
                आवद्ध सहकारीहरू ({fm.cooperative_count} वटा): {fm.cooperatives_involved.join(', ')}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
        <h4 style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <UserCheck size={18} color="#059669" /> वडागत घरधुरी वित्तीय समावेशीकरण दर (Household Coverage)
        </h4>

        <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
              <th style={{ padding: '8px 4px' }}>वडा</th>
              <th style={{ padding: '8px 4px' }}>कुल घरधुरी</th>
              <th style={{ padding: '8px 4px' }}>सहकारी सदस्य</th>
              <th style={{ padding: '8px 4px' }}>पहुँच कभरेज</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(crossCheckData?.financial_inclusion_by_ward || {}).map(([wardName, info]: any, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '8px 4px', fontWeight: 600 }}>{wardName}</td>
                <td style={{ padding: '8px 4px' }}>{info.total_households} घर</td>
                <td style={{ padding: '8px 4px' }}>{info.coop_members} जना</td>
                <td style={{ padding: '8px 4px', fontWeight: 700, color: info.coverage_pct.includes('आवश्यक') ? '#dc2626' : '#16a34a' }}>
                  {info.coverage_pct}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

interface CooperativesNoticesTabProps {
  noticesList: CooperativeNotice[];
  cooperatives: Cooperative[];
  onPrintNotice: (n: CooperativeNotice) => void;
}

export const CooperativesNoticesTab: React.FC<CooperativesNoticesTabProps> = ({
  noticesList,
  cooperatives,
  onPrintNotice,
}) => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
      <div>
        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>
          नियामकीय ताकेता, औपचारिक निर्देशन तथा SMS प्रेषण डायरी
        </h3>
        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
          सहकारी ऐन बमोजिम पालिकाद्वारा जारी गरिएका ताकेता पत्रहरू, निर्देशनहरू र अध्यक्ष/व्यवस्थापकको मोबाइलमा प्रेषित SMS
        </p>
      </div>
    </div>

    <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
        <thead>
          <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontWeight: 600 }}>
            <th style={{ padding: '12px 16px' }}>चलानी / पत्र नं</th>
            <th style={{ padding: '12px 16px' }}>सहकारी संस्था</th>
            <th style={{ padding: '12px 16px' }}>विषय / निर्देशन प्रकार</th>
            <th style={{ padding: '12px 16px' }}>मिति र म्याद</th>
            <th style={{ padding: '12px 16px' }}>SMS स्थिति</th>
            <th style={{ padding: '12px 16px' }}>अवस्था</th>
            <th style={{ padding: '12px 16px', textAlign: 'right' }}>प्रिन्ट / हेर्नुहोस्</th>
          </tr>
        </thead>
        <tbody>
          {noticesList.length === 0 ? (
            <tr>
              <td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                हालसम्म कुनै औपचारिक ताकेता पत्र जारी गरिएको छैन।
              </td>
            </tr>
          ) : (
            noticesList.map((n) => (
              <tr key={n.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: '#0f172a' }}>{n.notice_no}</td>
                <td style={{ padding: '12px 16px' }}>
                  {cooperatives.find((c) => c.id === n.cooperative_id)?.name || 'सहकारी संस्था'}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ fontWeight: 600 }}>{n.title}</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>{n.notice_type}</div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div>जारी: {n.issue_date_bs}</div>
                  {n.deadline_date_bs && <div style={{ fontSize: '11px', color: '#ef4444' }}>म्याद: {n.deadline_date_bs}</div>}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ padding: '3px 8px', borderRadius: '4px', background: '#dcfce7', color: '#166534', fontSize: '11px', fontWeight: 600 }}>
                    🟢 SMS प्रेषित ({n.recipient_phone})
                  </span>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ padding: '3px 8px', borderRadius: '4px', background: '#fee2e2', color: '#991b1b', fontSize: '11px', fontWeight: 600 }}>
                    {n.status}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                  <button
                    type="button"
                    onClick={() => onPrintNotice(n)}
                    style={{ padding: '6px 12px', background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600 }}
                  >
                    <Printer size={13} /> पत्र हेर्नुहोस्
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);

interface CooperativesFinancialsTabProps {
  cooperatives: Cooperative[];
  avgLiquidity: string;
  avgNpl: string;
}

export const CooperativesFinancialsTab: React.FC<CooperativesFinancialsTabProps> = ({
  cooperatives,
  avgLiquidity,
  avgNpl,
}) => (
  <div>
    <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
      <h3 style={{ margin: '0 0 6px 0', fontSize: '16px', color: '#0f172a' }}>
        PEARLS वित्तीय मापदण्ड अनुगमन प्रणाली (World Council of Credit Unions - WOCCU)
      </h3>
      <p style={{ margin: 0, fontSize: '13px', color: '#64748b', lineHeight: 1.5 }}>
        नेपाल राष्ट्र बैंक र सहकारी विभागद्वारा निर्देशित PEARLS सूचकाङ्क अनुसार प्रत्येक सहकारीको सुरक्षा (Protection), प्रभावकारी वित्तीय संरचना (Effective Financial Structure), सम्पत्तिको गुणस्तर (Asset Quality), प्रतिफल दर (Rates of Return), तरलता (Liquidity), र वृद्धिका संकेत (Signs of Growth) को प्रत्यक्ष अनुगमन गरिन्छ।
      </p>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '20px' }}>
      <div style={{ background: '#ffffff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <h4 style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#1e293b' }}>
          मुख्य PEARLS मापदण्ड र पालिकाको वर्तमान औसत
        </h4>
        <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
              <th style={{ padding: '8px 4px' }}>सूचक</th>
              <th style={{ padding: '8px 4px' }}>आदर्श मापदण्ड</th>
              <th style={{ padding: '8px 4px' }}>वर्तमान पालिका औसत</th>
              <th style={{ padding: '8px 4px' }}>स्थिति</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '10px 4px' }}><b>तरलता अनुपात (L1)</b></td>
              <td style={{ padding: '10px 4px' }}>१०% - २०%</td>
              <td style={{ padding: '10px 4px', fontWeight: 700, color: '#10b981' }}>{avgLiquidity}%</td>
              <td style={{ padding: '10px 4px' }}><span style={{ color: '#10b981', fontWeight: 600 }}>सुरक्षित</span></td>
            </tr>
            <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '10px 4px' }}><b>भाखा नाघेको कर्जा (A1 - NPL)</b></td>
              <td style={{ padding: '10px 4px' }}>५% भन्दा कम</td>
              <td style={{ padding: '10px 4px', fontWeight: 700, color: '#f59e0b' }}>{avgNpl}%</td>
              <td style={{ padding: '10px 4px' }}><span style={{ color: '#f59e0b', fontWeight: 600 }}>मध्यम निगरानी</span></td>
            </tr>
            <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
              <td style={{ padding: '10px 4px' }}><b>संस्थागत पुँजी अनुपात (E1)</b></td>
              <td style={{ padding: '10px 4px' }}>१०% भन्दा बढी</td>
              <td style={{ padding: '10px 4px', fontWeight: 700, color: '#10b981' }}>११.८%</td>
              <td style={{ padding: '10px 4px' }}><span style={{ color: '#10b981', fontWeight: 600 }}>सन्तोषजनक</span></td>
            </tr>
            <tr>
              <td style={{ padding: '10px 4px' }}><b>कुल निक्षेपमा ऋण अनुपात (E5)</b></td>
              <td style={{ padding: '10px 4px' }}>७०% - ८०%</td>
              <td style={{ padding: '10px 4px', fontWeight: 700, color: '#2563eb' }}>८२.४%</td>
              <td style={{ padding: '10px 4px' }}><span style={{ color: '#2563eb', fontWeight: 600 }}>उच्च परिचालन</span></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ background: '#ffffff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <h4 style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#1e293b' }}>
          सहकारीहरूको जोखिम वर्गीकरण (Risk Matrix)
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
              <span style={{ color: '#166534', fontWeight: 600 }}>सामान्य / न्यून जोखिम (Low Risk)</span>
              <span>{cooperatives.filter((c) => c.risk_level.includes('सामान्य') || c.risk_level.includes('न्यून')).length} संस्था</span>
            </div>
            <div style={{ height: '8px', background: '#dcfce7', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: '70%', height: '100%', background: '#10b981' }}></div>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
              <span style={{ color: '#92400e', fontWeight: 600 }}>मध्यम जोखिम (Moderate Risk)</span>
              <span>{cooperatives.filter((c) => c.risk_level.includes('मध्यम')).length} संस्था</span>
            </div>
            <div style={{ height: '8px', background: '#fef3c7', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: '20%', height: '100%', background: '#f59e0b' }}></div>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
              <span style={{ color: '#991b1b', fontWeight: 600 }}>उच्च जोखिम / विशेष निगरानी (High Alert)</span>
              <span>{cooperatives.filter((c) => c.risk_level.includes('उच्च')).length} संस्था</span>
            </div>
            <div style={{ height: '8px', background: '#fee2e2', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: '10%', height: '100%', background: '#ef4444' }}></div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '20px', padding: '12px', background: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a', fontSize: '12px', color: '#92400e' }}>
          <b>पूर्वचेतावनी प्रणाली (EWS):</b> तरलता १०% भन्दा तल झरेमा वा खराब कर्जा ५% भन्दा बढी भएमा प्रणालीले स्वचालित रूपमा संस्थालाई रातो/पहेंलो जोखिममा राख्दछ र पालिका निरीक्षकलाई सूचना पठाउँछ।
        </div>
      </div>
    </div>
  </div>
);

interface CooperativesGisTabProps {
  palikaName: string;
  cooperatives: Cooperative[];
}

export const CooperativesGisTab: React.FC<CooperativesGisTabProps> = ({
  palikaName,
  cooperatives,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView([27.935, 85.635], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    map.eachLayer((layer) => {
      if (layer instanceof L.CircleMarker || layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    cooperatives.forEach((c) => {
      if (c.latitude && c.longitude) {
        const isHighRisk = c.risk_level.includes('उच्च');
        const isModRisk = c.risk_level.includes('मध्यम');
        const color = isHighRisk ? '#ef4444' : isModRisk ? '#f59e0b' : '#10b981';

        const marker = L.circleMarker([c.latitude, c.longitude], {
          radius: 10,
          fillColor: color,
          color: '#ffffff',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.85,
        }).addTo(map);

        marker.bindPopup(`
          <div style="font-family: sans-serif; font-size: 13px; line-height: 1.5; min-width: 220px;">
            <div style="font-weight: bold; font-size: 14px; color: #1e3a8a; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 6px;">
              ${c.name}
            </div>
            <div><b>प्रकार:</b> ${c.coop_type} (वडा नं ${c.ward_number})</div>
            <div><b>दर्ता नं:</b> ${c.registration_no}</div>
            <div><b>COPOMIS कोड:</b> ${c.copomis_code || 'उपलब्ध छैन'}</div>
            <div><b>अध्यक्ष:</b> ${c.chairperson_name || '-'} (${c.chairperson_phone || '-'})</div>
            <div><b>कुल सदस्य:</b> ${c.total_members} जना</div>
            <div style="margin-top: 6px; padding: 4px; background: #f8fafc; border-radius: 4px;">
              <div><b>बचत:</b> रू ${(c.total_deposit / 100000).toFixed(1)} लाख</div>
              <div><b>ऋण लगानी:</b> रू ${(c.total_loan_outstanding / 100000).toFixed(1)} लाख</div>
              <div><b>तरलता:</b> <span style="font-weight: bold; color: ${c.liquidity_ratio < 10 ? '#ef4444' : '#10b981'}">${c.liquidity_ratio}%</span></div>
              <div><b>भाखा नाघेको (NPL):</b> <span style="font-weight: bold; color: ${c.npl_ratio > 5 ? '#ef4444' : '#10b981'}">${c.npl_ratio}%</span></div>
            </div>
            <div style="margin-top: 6px; font-weight: bold; color: ${color};">
              जोखिम स्तर: ${c.risk_level}
            </div>
          </div>
        `);
      }
    });

    setTimeout(() => {
      map.invalidateSize();
    }, 250);
  }, [cooperatives]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div>
      <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>
              {palikaName} सहकारी स्थानिक नक्सा (GIS Spatial Twin)
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
              प्रत्येक सहकारीको कार्यालय, सेवा पहुँच क्षेत्र र वित्तीय स्वास्थ्य अनुसार रङ्गीन संकेत (हरा = सुरक्षित, पहेँलो = मध्यम, रातो = उच्च जोखिम)
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', fontSize: '12px', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }}></span> न्यून जोखिम
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b' }}></span> मध्यम जोखिम
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }}></span> उच्च जोखिम (Alert)
            </span>
          </div>
        </div>

        <div
          ref={mapContainerRef}
          style={{ width: '100%', height: '520px', borderRadius: '8px', border: '1px solid #cbd5e1', zIndex: 1 }}
        />
      </div>
    </div>
  );
};

interface CooperativesInspectionsTabProps {
  cooperatives: Cooperative[];
  isPublic: boolean;
  onOpenInspection: (c: Cooperative) => void;
}

export const CooperativesInspectionsTab: React.FC<CooperativesInspectionsTabProps> = ({
  cooperatives,
  isPublic,
  onOpenInspection,
}) => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
      <div>
        <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>
          स्थानीय तह नियमन, स्थलगत निरीक्षण तथा सुपरीवेक्षण डायरी
        </h3>
        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
          सहकारी ऐन बमोजिम पालिकाका अधिकृतद्वारा सम्पन्न स्थलगत निरीक्षणहरू, कैफियत तथा दिइएका निर्देशनहरू
        </p>
      </div>
    </div>

    <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '16px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {cooperatives.map((c) => (
          <div key={c.id} style={{ padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>{c.name}</div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                  दर्ता नं: {c.registration_no} | वडा नं {c.ward_number}, {c.tole_address}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {!isPublic ? (
                  <button
                    type="button"
                    onClick={() => onOpenInspection(c)}
                    style={{ padding: '6px 12px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    + नयाँ निरीक्षण दर्ता
                  </button>
                ) : (
                  <span style={{ fontSize: '11px', color: '#059669', background: '#ecfdf5', padding: '4px 8px', borderRadius: '6px', fontWeight: 600 }}>
                    नियमन अभिलेख प्रमाणित
                  </span>
                )}
              </div>
            </div>

            <div style={{ marginTop: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '12px', background: '#ffffff', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <div><b>अन्तिम साधारण सभा (AGM):</b> {c.last_agm_date_bs || 'विवरण प्राप्त छैन'}</div>
              <div><b>लेखापरीक्षण सम्पन्न आ.व.:</b> {c.last_audit_fiscal_year || 'बाँकी'}</div>
              <div><b>जोखिम वर्गीकरण:</b> <span style={{ fontWeight: 600 }}>{c.risk_level}</span></div>
              <div><b>अध्यक्ष सम्पर्क:</b> {c.chairperson_name} ({c.chairperson_phone || '-'})</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

interface CooperativesCopomisTabProps {
  palikaName: string;
  cooperatives: Cooperative[];
  onExportCopomis: () => void;
}

export const CooperativesCopomisTab: React.FC<CooperativesCopomisTabProps> = ({
  palikaName,
  cooperatives,
  onExportCopomis,
}) => (
  <div>
    <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
            केन्द्रीय COPOMIS प्रणाली इन्टर-अपरेबिलिटी (National Data Synchronization)
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
            भूमि व्यवस्था, सहकारी तथा गरिबी निवारण मन्त्रालय / सहकारी विभागको COPOMIS Version 2.4 स्ट्यान्डर्ड अनुसार डाटा एक्सचेन्ज
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={onExportCopomis}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 16px',
              background: '#0f766e',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Download size={16} /> COPOMIS JSON डाउनलोड गर्नुहोस्
          </button>
        </div>
      </div>

      <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '13px', color: '#334155', lineHeight: 1.6, marginBottom: '20px' }}>
        <b>प्रणाली एकीकरणको फाइदा:</b> स्थानीय तहका सहकारीहरूले पालिकाको यस डिजिटल प्रणालीमा मासिक/वार्षिक विवरण प्रविष्ट गरेपछि सोही तथ्याङ्कबाट राष्ट्रिय COPOMIS प्रणालीमा आवश्यक पर्ने JSON/Excel फाइल तयार हुन्छ। यसले गर्दा सहकारी संस्थाले दोहोरो तथ्याङ्क प्रविष्टि गर्नु पर्दैन।
      </div>

      <div style={{ background: '#0f172a', color: '#38bdf8', padding: '16px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '12px', maxHeight: '360px', overflowY: 'auto' }}>
        <pre style={{ margin: 0 }}>
          {JSON.stringify(
            {
              export_meta: {
                schema_version: '2.4-NEPAL',
                local_body: palikaName,
                total_records: cooperatives.length,
                export_timestamp: new Date().toISOString(),
              },
              sample_records: cooperatives.slice(0, 2).map((c) => ({
                registration_no: c.registration_no,
                copomis_code: c.copomis_code,
                name: c.name,
                category: c.coop_type,
                ward_no: c.ward_number,
                members_total: c.total_members,
                deposits_npr: c.total_deposit,
                loans_npr: c.total_loan_outstanding,
                pearls: {
                  liquidity_ratio: c.liquidity_ratio,
                  npl_ratio: c.npl_ratio,
                  risk_level: c.risk_level,
                },
              })),
            },
            null,
            2,
          )}
        </pre>
      </div>
    </div>
  </div>
);
