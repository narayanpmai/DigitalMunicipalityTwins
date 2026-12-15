import React, { useState } from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import { useQuery } from '@tanstack/react-query';
import { useTenant } from '../../../context/TenantContext';
import { api } from '../../../api/client';
import {
  Home,
  Droplets,
  Flame,
  Search,
} from 'lucide-react';

interface MatrixSummary {
  totalHouseholds: number;
  safeWaterCount: number;
  safeWaterPct: number;
  electricityPct: number;
  toiletPct: number;
  housingTypes: Array<{ type: string; count: number; pct: number; color: string }>;
  waterSources: Array<{ source: string; count: number; pct: number; color: string }>;
  fuelTypes: Array<{ fuel: string; count: number; pct: number; color: string }>;
  wardSummary: Array<{
    wardNo: number;
    households: number;
    members: number;
    verifiedCount: number;
    atRiskCount: number;
    sampleToles: string;
  }>;
}

const toNepali = (val: number | string) => {
  const digits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(val).replace(/\d/g, (d) => digits[parseInt(d, 10)] ?? d);
};

export const HouseholdMatrixTab: React.FC = () => {
  const { tenantId } = useTenant();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWard, setSelectedWard] = useState<number>(0);

  const { data: summary, isLoading } = useQuery<MatrixSummary>({
    queryKey: ['household-matrix-summary', tenantId, selectedWard],
    queryFn: async () => {
      const res: any = await api.get('/demographics/households/matrix-summary', {
        params: selectedWard > 0 ? { ward: selectedWard } : undefined,
      });
      return res?.data || res;
    },
  });

  const totalHouseholds = summary?.totalHouseholds || 0;
  const housingTypes = summary?.housingTypes || [];
  const waterSources = summary?.waterSources || [];
  const fuelTypes = summary?.fuelTypes || [];
  const wardSummary = (summary?.wardSummary || []).filter((w) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      `वडा ${w.wardNo}`.includes(q) ||
      String(w.wardNo).includes(q) ||
      w.sampleToles.toLowerCase().includes(q)
    );
  });

  const wardOptions = Array.from(
    new Set((summary?.wardSummary || []).map((w) => w.wardNo))
  ).sort((a, b) => a - b);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* 1. TOP 4 LIVE HOUSING INDICATORS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        <div className="palika-glass-card" style={{ padding: '1.25rem', borderLeft: '4px solid #0284c7' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>कुल गणना भएका घरधुरी (Live DB)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#0f172a', margin: '4px 0' }}>
            {isLoading ? '...' : `${toNepali(totalHouseholds.toLocaleString())} घर`}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#0284c7', fontWeight: 700 }}>डिजिटल म्याट्रिक्समा अभिलेखीकृत</div>
        </div>

        <div className="palika-glass-card" style={{ padding: '1.25rem', borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>सुरक्षित खानेपानी पहुँच</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#047857', margin: '4px 0' }}>
            {totalHouseholds > 0 ? `${toNepali(summary?.safeWaterPct ?? 0)}%` : '—'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
            {totalHouseholds > 0
              ? `${toNepali((summary?.safeWaterCount || 0).toLocaleString())} घरधुरीमा धारा/सुरक्षित स्रोत`
              : 'तथ्याङ्क प्रविष्ट भएपछि देखिनेछ'}
          </div>
        </div>

        <div className="palika-glass-card" style={{ padding: '1.25rem', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>विद्युत/उर्जा सुविधा</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#b45309', margin: '4px 0' }}>
            {totalHouseholds > 0 ? `${toNepali(summary?.electricityPct ?? 0)}%` : '—'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>राष्ट्रिय ग्रिड + लघु-जलविद्युत</div>
        </div>

        <div className="palika-glass-card" style={{ padding: '1.25rem', borderLeft: '4px solid #8b5cf6' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>शौचालय सुविधा (ODF)</div>
          <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#6d28d9', margin: '4px 0' }}>
            {totalHouseholds > 0 ? `${toNepali(summary?.toiletPct ?? 0)}%` : '—'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#047857', fontWeight: 600 }}>प्रत्यक्ष सर्वेक्षण अभिलेखबाट</div>
        </div>
      </div>

      {/* 2. LIVE INFOGRAPHICS GAUGES GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
        <div className="palika-glass-card" style={{ padding: '1.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
            <Home size={18} className="text-blue-600" />
            <h4 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 900, color: '#0f172a' }}>घरको भौतिक बनोट (Structure Types)</h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {housingTypes.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>घरधुरी सर्वेक्षण डेटा उपलब्ध छैन।</div>
            ) : housingTypes.map((h, idx) => (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '3px' }}>
                  <span style={{ color: '#334155' }}>{h.type}</span>
                  <span style={{ color: h.color }}>{h.count.toLocaleString()} घर ({h.pct}%)</span>
                </div>
                <div className="palika-meter-track">
                  <div className="palika-meter-fill" style={{ width: `${h.pct}%`, backgroundColor: h.color }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="palika-glass-card" style={{ padding: '1.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
            <Droplets size={18} className="text-emerald-600" />
            <h4 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 900, color: '#0f172a' }}>खानेपानीको मुख्य स्रोत (Drinking Water)</h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {waterSources.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>खानेपानी स्रोत तथ्याङ्क उपलब्ध छैन।</div>
            ) : waterSources.map((w, idx) => (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '3px' }}>
                  <span style={{ color: '#334155' }}>{w.source}</span>
                  <span style={{ color: w.color }}>{w.count.toLocaleString()} घर ({w.pct}%)</span>
                </div>
                <div className="palika-meter-track">
                  <div className="palika-meter-fill" style={{ width: `${w.pct}%`, backgroundColor: w.color }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="palika-glass-card" style={{ padding: '1.4rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.65rem' }}>
            <Flame size={18} className="text-amber-600" />
            <h4 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 900, color: '#0f172a' }}>खाना पकाउने इन्धन (Cooking Fuel)</h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {fuelTypes.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>इन्धन तथ्याङ्क उपलब्ध छैन।</div>
            ) : fuelTypes.map((f, idx) => (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: '3px' }}>
                  <span style={{ color: '#334155' }}>{f.fuel}</span>
                  <span style={{ color: f.color }}>{f.count.toLocaleString()} घर ({f.pct}%)</span>
                </div>
                <div className="palika-meter-track">
                  <div className="palika-meter-fill" style={{ width: `${f.pct}%`, backgroundColor: f.color }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. WARD-WISE LIVE HOUSEHOLD MATRIX TABLE (Privacy-safe aggregate) */}
      <div className="palika-glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '1rem 1.4rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', background: '#f8fafc' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: '#0f172a' }}>
              वडागत डिजिटल घरधुरी म्याट्रिक्स सारांश (Live Ward Household Matrix)
            </h4>
            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>प्रत्यक्ष PostgreSQL घरधुरी अभिलेखबाट संकलित (व्यक्तिगत गोपनीयता सुरक्षित)</span>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              value={selectedWard}
              onChange={(e) => setSelectedWard(Number(e.target.value))}
              style={{ padding: '0.4rem 0.75rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 700, outline: 'none' }}
            >
              <option value={0}>सबै वडाहरू (All Wards)</option>
              {(wardOptions.length > 0 ? wardOptions : getTenantWardNumbers()).map((w) => (
                <option key={w} value={w}>वडा नं. {w}</option>
              ))}
            </select>

            <div style={{ position: 'relative', width: '210px' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                type="text"
                placeholder="वडा वा टोल/बस्ती खोज..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ width: '100%', padding: '0.4rem 0.65rem 0.4rem 2rem', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '0.82rem', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="agri-pro-table">
            <thead>
              <tr>
                <th style={{ padding: '0.85rem 1.2rem' }}>वडा नं.</th>
                <th>प्रमुख टोल/बस्तीहरू</th>
                <th style={{ textAlign: 'center' }}>कुल घरधुरी</th>
                <th style={{ textAlign: 'center' }}>अनुमानित जनसंख्या</th>
                <th style={{ textAlign: 'center' }}>प्रमाणित घरधुरी</th>
                <th style={{ textAlign: 'center' }}>जोखिमयुक्त घरधुरी</th>
              </tr>
            </thead>
            <tbody>
              {wardSummary.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748b', fontWeight: 600 }}>
                    {isLoading ? 'तथ्याङ्क लोड हुँदैछ...' : 'यस पालिकाको घरधुरी म्याट्रिक्स लगत प्रविष्ट हुन बाँकी छ।'}
                  </td>
                </tr>
              ) : wardSummary.map((w) => (
                <tr key={w.wardNo}>
                  <td style={{ padding: '0.85rem 1.2rem', fontWeight: 800, color: '#0f4c81' }}>
                    वडा नं. {toNepali(w.wardNo)}
                  </td>
                  <td style={{ color: '#475569' }}>{w.sampleToles}</td>
                  <td style={{ textAlign: 'center', fontWeight: 800, color: '#0f172a' }}>{toNepali(w.households.toLocaleString())}</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>{toNepali(w.members.toLocaleString())} जना</td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: '#d1fae5', color: '#065f46', fontWeight: 800, fontSize: '0.75rem' }}>
                      ✓ {toNepali(w.verifiedCount.toLocaleString())}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '4px', background: w.atRiskCount > 0 ? '#fee2e2' : '#f1f5f9', color: w.atRiskCount > 0 ? '#b91c1c' : '#64748b', fontWeight: 700, fontSize: '0.75rem' }}>
                      {toNepali(w.atRiskCount.toLocaleString())}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
