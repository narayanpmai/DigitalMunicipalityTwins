import React, { useState, useEffect } from 'react';
import { QrCode, X, Printer, ShieldCheck } from 'lucide-react';
import QRCode from 'qrcode';
import type { HouseholdRecord } from '../../../api/demographics';
import { printElement } from '../../../components/common/CentralLetterhead';
import { toNepaliDigits } from '../../../utils/nepaliCalendar';

interface DigitalHousePlateModalProps {
  household: HouseholdRecord | null;
  palikaName: string;
  onClose: () => void;
}

export const DigitalHousePlateModal: React.FC<DigitalHousePlateModalProps> = ({
  household,
  palikaName,
  onClose,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!household) {
      setQrDataUrl('');
      return;
    }
    const token = household.qrToken || household.matrixHouseNo || household.id;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://digitaltwin.smartptrm.com';
    const verifyPayload = `${origin}/verify-house/${token}?house=${encodeURIComponent(household.matrixHouseNo || '')}`;
    QRCode.toDataURL(verifyPayload, {
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [household]);

  if (!household) return null;

  const lat = household.gpsLat ?? household.latitude;
  const lon = household.gpsLon ?? household.longitude;
  const plusCode = household.googlePlusCode || '—';
  const qrToken = household.qrToken || household.id?.slice(0, 12);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        zIndex: 1300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '580px',
          overflow: 'hidden',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.35)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '0.9rem 1.25rem',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                backgroundColor: '#eff6ff',
                color: '#1d4ed8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <QrCode size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#0f172a' }}>
                डिजिटल घर नम्बर प्लेट (Digital House Plate)
              </div>
              <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
                घरधुरी प्रमाणीकरण तथा आधिकारिक QR कोड
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Printable Blue Metal/Acrylic Plate Preview */}
        <div style={{ padding: '1.25rem' }}>
          <div
            id="printable-digital-house-plate"
            style={{
              background: 'linear-gradient(135deg, #0b2259 0%, #153e90 58%, #1d4ed8 100%)',
              borderRadius: '14px',
              padding: '1.35rem 1.45rem',
              color: '#ffffff',
              position: 'relative',
              overflow: 'hidden',
              border: '2px solid rgba(255,255,255,0.22)',
              boxShadow: '0 12px 28px rgba(15, 46, 110, 0.35)',
            }}
          >
            {/* Subtle watermark shield */}
            <ShieldCheck
              size={145}
              style={{
                position: 'absolute',
                right: '-14px',
                bottom: '-18px',
                color: 'rgba(255,255,255,0.08)',
                pointerEvents: 'none',
              }}
            />

            {/* Top Official Heading */}
            <div style={{ textAlign: 'center', marginBottom: '1rem', position: 'relative', zIndex: 1 }}>
              <div style={{ fontSize: '0.74rem', color: '#cbd5e1', fontWeight: 600 }}>
                नेपाल सरकार • स्थानीय तह डिजिटल प्रोफाइल प्रणाली
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#fde047', marginTop: '2px', letterSpacing: '0.01em' }}>
                {palikaName}
              </div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#ffffff', marginTop: '2px' }}>
                वडा नं. {toNepaliDigits(household.wardNumber)}
              </div>
            </div>

            {/* Center QR + House Details */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.15rem',
                position: 'relative',
                zIndex: 1,
                flexWrap: 'wrap',
              }}
            >
              {/* Left QR Card */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '10px',
                  padding: '0.45rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="House QR Code" style={{ width: '112px', height: '112px', display: 'block' }} />
                ) : (
                  <div style={{ width: '112px', height: '112px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0f172a', fontSize: '0.7rem' }}>
                    QR Loading...
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1e3a8a', marginTop: '3px', letterSpacing: '0.06em' }}>
                  SCAN TO VERIFY
                </div>
              </div>

              {/* Right Official Matrix Info */}
              <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                <div style={{ fontSize: '0.75rem', color: '#bfdbfe', fontWeight: 700, letterSpacing: '0.04em', marginBottom: '4px' }}>
                  अधिकारिक घर नम्बर (HOUSE NUMBER)
                </div>
                <div
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.14)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    borderRadius: '8px',
                    padding: '0.45rem 0.7rem',
                    fontFamily: 'monospace',
                    fontSize: '1.25rem',
                    fontWeight: 900,
                    letterSpacing: '0.03em',
                    color: '#ffffff',
                    lineHeight: 1.2,
                    marginBottom: '0.65rem',
                    wordBreak: 'break-all',
                  }}
                >
                  {household.matrixHouseNo}
                </div>

                <div style={{ fontSize: '0.75rem', color: '#bfdbfe' }}>घरमूलीको नाम:</div>
                <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#ffffff', marginBottom: '0.45rem' }}>
                  {household.householdName || 'निजी घरधुरी'}
                </div>

                <div style={{ fontSize: '0.75rem', color: '#bfdbfe' }}>Google Plus Code:</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, fontFamily: 'monospace', color: '#fde047' }}>
                  {plusCode}
                </div>
              </div>
            </div>

            {/* Bottom GPS & Token Footer */}
            <div
              style={{
                borderTop: '1px solid rgba(255,255,255,0.18)',
                marginTop: '1rem',
                paddingTop: '0.6rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.75rem',
                color: '#cbd5e1',
                fontFamily: 'monospace',
                position: 'relative',
                zIndex: 1,
              }}
            >
              <span>
                📍 {lat ? Number(lat).toFixed(5) : '—'}, {lon ? Number(lon).toFixed(5) : '—'}
              </span>
              <span>Token: {String(qrToken).slice(0, 14)}</span>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '0.85rem 1.25rem',
            borderTop: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.73rem', color: '#64748b' }}>
            * यो प्लेट ऐक्रिलिक/मेटल सिटमा प्रिन्ट गरी घरको ढोकामा टाँस्न प्रयोग गर्न सकिन्छ।
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#334155',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              रद्द गर्नुहोस्
            </button>
            <button
              type="button"
              onClick={() => printElement('printable-digital-house-plate', 'A5')}
              style={{
                padding: '0.45rem 1rem',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#1d4ed8',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Printer size={15} /> प्लेट प्रिन्ट गर्नुहोस्
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
