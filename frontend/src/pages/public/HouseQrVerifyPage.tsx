import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  QrCode,
  ShieldCheck,
  Search,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  Home,
  Lock,
} from 'lucide-react';
import { demographicsApi } from '../../api/demographics';
import { toNepaliDigits } from '../../utils/nepaliCalendar';

interface HouseVerifyResult {
  verified: boolean;
  lookupMode?: 'qr_token' | 'matrix_no';
  matrixHouseNo: string;
  wardNumber: number;
  tole: string;
  address: string;
  googlePlusCode: string;
  verificationStatus: string;
  maskedHead: string;
  isAtRisk: boolean;
  riskLevel: string;
}

export const HouseQrVerifyPage: React.FC = () => {
  const { token: paramToken } = useParams<{ token?: string }>();
  const [searchParams] = useSearchParams();
  const houseQuery = searchParams.get('house') || '';

  const [inputCode, setInputCode] = useState<string>(paramToken || houseQuery || '');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<HouseVerifyResult | null>(null);

  const runVerify = async (lookup: string) => {
    const clean = lookup.trim();
    if (!clean) {
      setError('कृपया डिजिटल घर नम्बर (जस्तै: P03-D35-M388-W01-H0001) वा QR टोकन प्रविष्ट गर्नुहोस्।');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await demographicsApi.verifyHouseholdQr(clean);
      setResult(data);
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        'उल्लेखित QR टोकन वा घर नम्बर प्रणालीमा फेला परेन। कृपया सही कोड जाँच गर्नुहोस्।';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = paramToken || houseQuery;
    if (initial) {
      setInputCode(initial);
      void runVerify(initial);
    }
  }, [paramToken, houseQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runVerify(inputCode);
  };

  return (
    <div style={{ minHeight: '80vh', background: '#f8fafc', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #2460B9 0%, #19478C 100%)',
            color: '#ffffff',
            borderRadius: '16px',
            padding: '1.75rem',
            marginBottom: '1.5rem',
            boxShadow: '0 10px 25px -5px rgba(36, 96, 185, 0.3)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '0.65rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.16)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <QrCode size={26} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800 }}>
                डिजिटल घर नम्बर प्लेट प्रमाणीकरण (House QR Verify)
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#cbd5e1' }}>
                आधिकारिक घर नम्बर प्लेट तथा Google Plus Code सत्यता जाँच प्रणाली
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginTop: '0.85rem',
              padding: '0.55rem 0.85rem',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.1)',
              fontSize: '0.78rem',
              color: '#e2e8f0',
            }}
          >
            <Lock size={14} />
            <span>
              नागरिकको वैयक्तिक गोपनीयता सुरक्षाका लागि सार्वजनिक प्रमाणीकरणमा आंशिक विवरण मात्र देखाइन्छ।
            </span>
          </div>
        </div>

        {/* Search Box */}
        <form
          onSubmit={handleSubmit}
          style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '1.25rem',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 8px rgba(15,23,42,0.04)',
            marginBottom: '1.25rem',
          }}
        >
          <label
            htmlFor="house-verify-input"
            style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}
          >
            आधिकारिक घर नम्बर (Matrix No.) वा QR टोकन प्रविष्ट गर्नुहोस्
          </label>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <input
              id="house-verify-input"
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="उदाहरण: P03-D35-M388-W01-H0001"
              style={{
                flex: '1 1 260px',
                padding: '0.68rem 0.9rem',
                borderRadius: '10px',
                border: '1.5px solid #cbd5e1',
                fontSize: '0.92rem',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '0.68rem 1.25rem',
                borderRadius: '10px',
                border: 'none',
                background: '#003893',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              प्रमाणीकरण जाँच गर्नुहोस्
            </button>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '14px',
              padding: '1.15rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              color: '#b91c1c',
            }}
          >
            <XCircle size={22} />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>प्रमाणीकरण असफल</div>
              <div style={{ fontSize: '0.84rem', marginTop: '2px' }}>{error}</div>
            </div>
          </div>
        )}

        {/* Result */}
        {result && (
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              border: '2px solid #10b981',
              padding: '1.5rem',
              boxShadow: '0 8px 20px rgba(16, 185, 129, 0.1)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                paddingBottom: '1rem',
                borderBottom: '1px solid #e2e8f0',
                marginBottom: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#047857' }}>
                <ShieldCheck size={28} />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                    आधिकारिक डिजिटल घरधुरी प्रमाणित (Verified)
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                    प्रमाणीकरण स्थिति: {result.verificationStatus === 'approved' ? 'स्वीकृत / आधिकारिक' : result.verificationStatus}
                  </div>
                </div>
              </div>
              <span
                style={{
                  background: '#ecfdf5',
                  color: '#065f46',
                  border: '1px solid #a7f3d0',
                  borderRadius: '999px',
                  padding: '0.3rem 0.8rem',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <CheckCircle2 size={14} />
                सक्रिय अभिलेख
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '0.9rem',
              }}
            >
              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '10px' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700 }}>सरकारी म्याट्रिक्स घर नं.</div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '3px' }}>
                  {result.matrixHouseNo}
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '10px' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700 }}>घरमूली (आंशिक नाम)</div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginTop: '3px' }}>
                  {result.maskedHead}
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '10px' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700 }}>वडा तथा टोल / ठेगाना</div>
                <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Home size={15} color="#0284c7" />
                  वडा नं. {toNepaliDigits(result.wardNumber || 1)}
                  {result.tole ? `, ${result.tole}` : ''}
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '0.85rem', borderRadius: '10px' }}>
                <div style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700 }}>Google Plus Code</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0369a1', marginTop: '3px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <MapPin size={15} />
                    {result.googlePlusCode || (result.lookupMode === 'matrix_no' ? 'गोपनीयताका लागि लुकाइएको' : 'उपलब्ध छैन')}
                  </span>
                  {result.googlePlusCode && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(result.googlePlusCode)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#ffffff',
                        background: '#0284c7',
                        padding: '0.25rem 0.55rem',
                        borderRadius: '6px',
                        textDecoration: 'none',
                      }}
                    >
                      Google Maps →
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: '1rem',
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                background: result.isAtRisk ? '#fef2f2' : '#f0fdf4',
                border: `1px solid ${result.isAtRisk ? '#fecaca' : '#bbf7d0'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', fontWeight: 700, color: result.isAtRisk ? '#b91c1c' : '#166534' }}>
                {result.isAtRisk ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
                <span>विपद् जोखिम वर्गीकरण: {result.isAtRisk ? `उच्च/मध्यम (${result.riskLevel})` : 'सुरक्षित क्षेत्र (Low Risk)'}</span>
              </div>
              <Link
                to="/login?redirect=/app/demographics/households"
                style={{ fontSize: '0.78rem', fontWeight: 700, color: '#003893', textDecoration: 'none' }}
              >
                कर्मचारी लगइन (पूर्ण विवरण) →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HouseQrVerifyPage;
