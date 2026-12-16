import React, { useEffect } from 'react';
import { Coins, Printer, Calculator, Receipt } from 'lucide-react';
import { TaxCalculatorCard } from '../../revenue/components/TaxCalculatorCard';
import { revenueApi, type RevenueRecord } from '../../../api/revenue';
import { useTenant } from '../../../context/TenantContext';

export interface MobileTaxPrefill {
  revenueHead: string;
  baseAmount: number;
  discountAmount: number;
  fineAmount: number;
  netAmount: number;
  details: any;
}

interface CitizenPwaRevenueTabProps {
  revenueRecords: RevenueRecord[];
  setRevenueRecords: React.Dispatch<React.SetStateAction<RevenueRecord[]>>;
  onOpenPayModal: (prefill: MobileTaxPrefill) => void;
  onSelectReceipt: (record: RevenueRecord) => void;
}

export const CitizenPwaRevenueTab: React.FC<CitizenPwaRevenueTabProps> = ({
  revenueRecords,
  setRevenueRecords,
  onOpenPayModal,
  onSelectReceipt,
}) => {
  const { tenantId } = useTenant();
  useEffect(() => {
    if (revenueRecords.length === 0) {
      revenueApi
        .getRevenueRecords()
        .then((res) => setRevenueRecords(((res as any)?.data ?? res) || []))
        .catch((err) => console.warn('Revenue records fetch error:', err));
    }
  }, []);

  const setMobileTaxPrefill = onOpenPayModal;
  const setShowMobileTaxPayModal = (open: boolean) => {
    if (!open) return;
  };
  const setMobileReceiptData = (rec: RevenueRecord | null) => {
    if (rec) onSelectReceipt(rec);
  };

  return (
        <div>
          {/* Top Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, #0f766e 0%, #042f2e 100%)',
              color: '#ffffff',
              borderRadius: '14px',
              padding: '1.25rem',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
              <Coins size={24} color="#5eead4" />
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>
                डिजिटल कर तथा ई-पेमेन्ट गेटवे (Mobile e-Tax)
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#ccfbf1', lineHeight: 1.4 }}>
              घरमै बसी सम्पत्ति कर, व्यवसाय कर र मालपोत कर हिसाब गर्नुहोस् र Fonepay, eSewa, Khalti, ConnectIPS बाट तुरुन्त भुक्तानी गर्नुहोस्
            </p>
          </div>

          {/* Interactive Tax Calculator */}
          <TaxCalculatorCard
            onProceedToPayment={(calcDetails) => {
              setMobileTaxPrefill({
                revenueHead: calcDetails.revenueHead,
                baseAmount: calcDetails.baseAmount,
                discountAmount: calcDetails.discountAmount,
                fineAmount: calcDetails.fineAmount,
                netAmount: calcDetails.netAmount,
                details: calcDetails.details,
              });
              setShowMobileTaxPayModal(true);
            }}
          />

          {/* Recent Receipts / Lookup */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              border: '1.5px solid #e2e8f0',
              padding: '1.25rem',
              boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Receipt size={17} color="#0f766e" />
                <span>मेरो कर दाखिला तथा मलेप १०२ रसिदहरू</span>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                कुल {revenueRecords.length} वटा अभिलेख
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {revenueRecords.slice(0, 5).map((rec) => {
                const rNo = rec.receiptNo || rec.receiptNumber || `${(tenantId || 'PAL').toUpperCase().slice(0, 4)}-REV-2081-00001`;
                const amt = Number(rec.amount || rec.totalAmount || 0);

                return (
                  <div
                    key={rec.id}
                    style={{
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '0.75rem 1rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>
                        {rec.payerName}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#0f766e', fontFamily: 'monospace' }}>
                        {rNo} • {rec.revenueHead || rec.type}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 800, color: '#15803d', fontSize: '0.9rem' }}>
                          रु. {amt.toLocaleString('ne-NP')}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                          {rec.paymentGateway || rec.paymentMethod || 'e-Payment'}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setMobileReceiptData(rec)}
                        style={{
                          padding: '0.35rem 0.65rem',
                          backgroundColor: '#f0fdfa',
                          border: '1px solid #99f6e4',
                          color: '#0f766e',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                        }}
                      >
                        <Printer size={13} />
                        <span>रसिद</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

  );
};

export default CitizenPwaRevenueTab;
