import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  DollarSign,
  BarChart3,
  Download,
  Calendar,
  Landmark,
  Activity,
  RefreshCw,
} from 'lucide-react';
import { api } from '../../api/client';
import { useTenant } from '../../context/TenantContext';
import { useFiscalYear } from '../../context/FiscalYearContext';

interface BudgetRow {
  id: string;
  title: string;
  subHeadNo?: string;
  expenseType?: string;
  fiscalYear: string;
  type: string;
  status: string;
  sector: string;
  wardNumber?: number;
  allocatedAmount: number;
  releasedAmount: number;
  spentAmount: number;
  sourceOfFund: string;
}

const formatNPR = (n: number, short = false) => {
  const val = Number(n || 0);
  if (short) {
    if (val >= 10_000_000) return `रु. ${(val / 10_000_000).toFixed(2)} करोड`;
    if (val >= 100_000) return `रु. ${(val / 100_000).toFixed(2)} लाख`;
    return `रु. ${val.toLocaleString()}`;
  }
  return `रु. ${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const pct = (spent: number, allocated: number) => {
  if (!allocated || allocated <= 0) return 0;
  return Number(((spent / allocated) * 100).toFixed(2));
};

export const BudgetTrackerPage: React.FC = () => {
  const { settings, tenantId } = useTenant();
  const { activeFiscalYear, currentFiscalYear, fiscalYears } = useFiscalYear();
  const location = useLocation();
  const navigate = useNavigate();

  const palikaName = settings?.palika_name || settings?.office_name || 'स्थानीय तह';
  const defaultFy = activeFiscalYear || currentFiscalYear?.name || '२०८१/०८२';
  const isAdmin = location.pathname.startsWith('/app');

  const [selectedFY, setSelectedFY] = useState<string>(defaultFy);
  const [userPickedFy, setUserPickedFy] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'expenditure' | 'detailed_table' | 'income'>('expenditure');

  React.useEffect(() => {
    if (!userPickedFy && defaultFy && defaultFy !== selectedFY) {
      setSelectedFY(defaultFy);
    }
  }, [defaultFy, userPickedFy, selectedFY]);

  const { data: budgetRows = [], isLoading: isBudgetsLoading } = useQuery<BudgetRow[]>({
    queryKey: ['public-budgets', tenantId, selectedFY],
    queryFn: () =>
      api.get('/budgets', {
        params: selectedFY !== 'all' ? { fiscalYear: selectedFY } : undefined,
      }),
  });

  const { data: revStats } = useQuery<{ totalRevenue?: number; totalReceipts?: number; byType?: Record<string, number> }>({
    queryKey: ['budget-tracker-rev-stats', tenantId, selectedFY],
    queryFn: () =>
      api.get('/revenue/stats', {
        params: selectedFY !== 'all' ? { fiscalYear: selectedFY } : undefined,
      }),
  });

  const sectorSummaries = useMemo(() => {
    const grouped: Record<string, { name: string; allocated: number; spent: number; count: number }> = {};
    budgetRows.forEach((b) => {
      const sec = b.sector || 'विविध क्षेत्र';
      if (!grouped[sec]) grouped[sec] = { name: sec, allocated: 0, spent: 0, count: 0 };
      grouped[sec].allocated += Number(b.allocatedAmount || 0);
      grouped[sec].spent += Number(b.spentAmount || 0);
      grouped[sec].count += 1;
    });
    return Object.values(grouped).sort((a, b) => b.allocated - a.allocated);
  }, [budgetRows]);

  const sourceSummaries = useMemo(() => {
    const grouped: Record<string, { name: string; allocated: number; spent: number }> = {};
    budgetRows.forEach((b) => {
      const src = b.sourceOfFund || 'अन्य स्रोत';
      if (!grouped[src]) grouped[src] = { name: src, allocated: 0, spent: 0 };
      grouped[src].allocated += Number(b.allocatedAmount || 0);
      grouped[src].spent += Number(b.spentAmount || 0);
    });
    return Object.values(grouped).sort((a, b) => b.allocated - a.allocated);
  }, [budgetRows]);

  const totalBudget = budgetRows.reduce((acc, b) => acc + Number(b.allocatedAmount || 0), 0);
  const totalSpent = budgetRows.reduce((acc, b) => acc + Number(b.spentAmount || 0), 0);
  const remainingBudget = Math.max(0, totalBudget - totalSpent);
  const overallPct = pct(totalSpent, totalBudget);
  const totalRevenue = Number(revStats?.totalRevenue || 0);

  const fyOptions = Array.from(
    new Set([defaultFy, ...(fiscalYears || []).map((f) => f.name)])
  );

  return (
    <div style={{ padding: '24px 28px', background: '#F8FAFC', minHeight: '100vh', fontFamily: "'Noto Sans Devanagari','Outfit','Inter',sans-serif", color: '#0F172A' }}>
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#EBF3FA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BarChart3 size={22} color="#0F4C81" />
              </div>
              <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                SuTRA बजेट तथा वित्तीय पारदर्शिता ट्र्याकर
              </h1>
            </div>
            <p style={{ color: '#64748B', fontSize: '0.85rem', margin: 0 }}>
              {palikaName} — आर्थिक वर्ष {selectedFY === 'all' ? 'सबै' : selectedFY} (प्रत्यक्ष PostgreSQL तथ्याङ्क)
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('/app/gon-sync')}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: '#059669', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
              >
                <RefreshCw size={14} /> SuTRA Excel / API सिङ्क
              </button>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#FFFFFF', border: '1.5px solid #CBD5E1', borderRadius: '8px', padding: '6px 10px', fontSize: '0.82rem' }}>
              <Calendar size={15} color="#0F4C81" />
              <select
                value={selectedFY}
                onChange={(e) => {
              setUserPickedFy(true);
              setSelectedFY(e.target.value);
            }}
                style={{ border: 'none', background: 'transparent', fontWeight: 700, color: '#0F172A', outline: 'none', cursor: 'pointer' }}
              >
                <option value="all">सबै आ.व.</option>
                {fyOptions.map((fy) => (
                  <option key={fy} value={fy}>आ.व. {fy}</option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: '#0F4C81', color: '#FFFFFF', border: 'none', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
            >
              <Download size={14} /> PDF प्रिन्ट
            </button>
          </div>
        </div>

        {/* 4 Live KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: '14px', marginTop: '18px' }}>
          {[
            { label: 'कुल विनियोजित बजेट', value: formatNPR(totalBudget, true), sub: `${budgetRows.length} बजेट कार्यक्रम`, icon: <DollarSign size={20} color="#0F4C81" />, iconBg: '#EBF3FA' },
            { label: 'यथार्थ खर्च', value: formatNPR(totalSpent, true), sub: `${overallPct}% खर्च प्रगति`, icon: <TrendingUp size={20} color="#047857" />, iconBg: '#ECFDF5' },
            { label: 'बाँकी बजेट', value: formatNPR(remainingBudget, true), sub: `${(100 - overallPct).toFixed(1)}% शेष`, icon: <Activity size={20} color="#B45309" />, iconBg: '#FFFBEB' },
            { label: 'आन्तरिक राजस्व संकलन', value: formatNPR(totalRevenue, true), sub: `${revStats?.totalReceipts || 0} कर रसिद`, icon: <Landmark size={20} color="#7C3AED" />, iconBg: '#F5F3FF' },
          ].map((kpi) => (
            <div key={kpi.label} style={{ background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: '14px', padding: '16px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: kpi.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                {kpi.icon}
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0F172A' }}>{kpi.value}</div>
              <div style={{ fontSize: '0.86rem', color: '#475569', fontWeight: 700, marginTop: '2px' }}>{kpi.label}</div>
              <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '2px' }}>{kpi.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '6px', background: '#E2E8F0', padding: '4px', borderRadius: '10px', marginBottom: '16px', width: 'fit-content' }}>
        {[
          { id: 'expenditure', label: 'क्षेत्रगत खर्च (LGOA/SuTRA)' },
          { id: 'detailed_table', label: 'विस्तृत बजेट शीर्षक तालिका' },
          { id: 'income', label: 'बजेट स्रोत तथा राजस्व शीर्षक' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            style={{
              padding: '8px 16px',
              fontSize: '0.86rem',
              fontWeight: 700,
              borderRadius: '7px',
              border: 'none',
              cursor: 'pointer',
              background: activeTab === tab.id ? '#FFFFFF' : 'transparent',
              color: activeTab === tab.id ? '#0F4C81' : '#475569',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isBudgetsLoading ? (
        <div style={{ background: '#FFFFFF', borderRadius: '12px', padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
          बजेट तथ्याङ्क लोड हुँदैछ...
        </div>
      ) : activeTab === 'expenditure' ? (
        sectorSummaries.length === 0 ? (
          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px dashed #CBD5E1', padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
            यस आर्थिक वर्ष ({selectedFY}) का लागि हालसम्म SuTRA / बजेट कार्यक्रम प्रविष्ट गरिएको छैन।
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '14px' }}>
            {sectorSummaries.map((sec) => {
              const p = pct(sec.spent, sec.allocated);
              return (
                <div key={sec.name} style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.96rem', color: '#0F172A' }}>{sec.name}</span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0F4C81', background: '#EFF6FF', padding: '2px 8px', borderRadius: '999px' }}>
                      {sec.count} कार्यक्रम
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#475569', marginBottom: '6px' }}>
                    <span>विनियोजित: <strong>{formatNPR(sec.allocated, true)}</strong></span>
                    <span>खर्च: <strong style={{ color: '#059669' }}>{formatNPR(sec.spent, true)}</strong></span>
                  </div>
                  <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min(100, p)}%`, height: '100%', background: '#0F4C81' }} />
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '0.74rem', color: '#0F4C81', fontWeight: 700, marginTop: '4px' }}>{p}% खर्च</div>
                </div>
              );
            })}
          </div>
        )
      ) : activeTab === 'detailed_table' ? (
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ background: '#0F4C81', color: '#FFFFFF', textAlign: 'left' }}>
                <th style={{ padding: '10px 12px' }}>उपशीर्षक कोड</th>
                <th style={{ padding: '10px 12px' }}>कार्यक्रम / योजना नाम</th>
                <th style={{ padding: '10px 12px' }}>क्षेत्र / प्रकार</th>
                <th style={{ padding: '10px 12px' }}>स्रोत</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>विनियोजित (रु.)</th>
                <th style={{ padding: '10px 12px', textAlign: 'right' }}>खर्च (रु.)</th>
              </tr>
            </thead>
            <tbody>
              {budgetRows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>कुनै बजेट रेकर्ड छैन।</td>
                </tr>
              ) : (
                budgetRows.map((b) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid #E2E8F0' }}>
                    <td style={{ padding: '9px 12px', fontFamily: 'monospace' }}>{b.subHeadNo || '-'}</td>
                    <td style={{ padding: '9px 12px', fontWeight: 700 }}>{b.title}</td>
                    <td style={{ padding: '9px 12px' }}>{b.sector} ({b.expenseType || b.type})</td>
                    <td style={{ padding: '9px 12px' }}>{b.sourceOfFund}</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 700 }}>{Number(b.allocatedAmount || 0).toLocaleString()}</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', color: '#059669', fontWeight: 700 }}>{Number(b.spentAmount || 0).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '16px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '0.98rem', fontWeight: 800 }}>बजेट स्रोत अनुसार वितरण (SuTRA Sources)</h3>
            {sourceSummaries.length === 0 ? (
              <div style={{ color: '#64748B', fontSize: '0.82rem' }}>बजेट स्रोत तथ्याङ्क उपलब्ध छैन।</div>
            ) : (
              sourceSummaries.map((s) => (
                <div key={s.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: '0.84rem' }}>
                  <span style={{ fontWeight: 600 }}>{s.name}</span>
                  <strong style={{ color: '#0F4C81' }}>{formatNPR(s.allocated, true)}</strong>
                </div>
              ))
            )}
          </div>

          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '16px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '0.98rem', fontWeight: 800 }}>आन्तरिक राजस्व शीर्षक अनुसार संकलन</h3>
            {!revStats?.byType || Object.keys(revStats.byType).length === 0 ? (
              <div style={{ color: '#64748B', fontSize: '0.82rem' }}>राजस्व रसिद तथ्याङ्क उपलब्ध छैन।</div>
            ) : (
              Object.entries(revStats.byType).map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: '0.84rem' }}>
                  <span style={{ fontWeight: 600 }}>{k}</span>
                  <strong style={{ color: '#059669' }}>{formatNPR(Number(v || 0), true)}</strong>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
