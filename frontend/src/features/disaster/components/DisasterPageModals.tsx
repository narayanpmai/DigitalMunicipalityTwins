import React from 'react';
import { getTenantWardNumbers } from '@/hooks/useTenantWards';
import {
  Boxes,
  Camera,
  Coins,
  ShieldCheck,
  Video,
} from 'lucide-react';
import type {
  DisasterEvent,
  DisasterFundDistribution,
  EmergencyContact,
  ReliefInventoryItem,
  Shelter,
  VulnerableSettlement,
} from '../../../api/disaster';
import type { CameraItem } from '../../../api/municipality';
import { DisasterModal } from './DisasterModal';
import { EmergencyContactModal } from './EmergencyContactModal';
import { AddShelterModal } from './AddShelterModal';

export interface DisasterPageModalsProps {
  selectedCamera: CameraItem | null;
  setSelectedCamera: React.Dispatch<React.SetStateAction<CameraItem | null>>;
  cameraPingMutation: { mutate: (args: { cameraId: string; count: number }) => void };

  isEventModalOpen: boolean;
  setIsEventModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedEvent: DisasterEvent | null;
  setSelectedEvent: React.Dispatch<React.SetStateAction<DisasterEvent | null>>;
  createEventMutation: { mutate: (data: Partial<DisasterEvent>) => void; isPending: boolean };
  updateEventMutation: { mutate: (args: { id: string; data: Partial<DisasterEvent> }) => void; isPending: boolean };

  isContactModalOpen: boolean;
  setIsContactModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  createContactMutation: { mutate: (data: Partial<EmergencyContact>) => void; isPending: boolean };

  isShelterModalOpen: boolean;
  setIsShelterModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedShelter: Shelter | null;
  setSelectedShelter: React.Dispatch<React.SetStateAction<Shelter | null>>;
  createShelterMutation: { mutate: (data: Partial<Shelter>) => void; isPending: boolean };
  updateShelterMutation: { mutate: (args: { id: string; data: Partial<Shelter> }) => void; isPending: boolean };

  isReliefModalOpen: boolean;
  setIsReliefModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  createReliefItemMutation: { mutate: (payload: Omit<ReliefInventoryItem, 'id'>) => void; isPending: boolean };

  isFundModalOpen: boolean;
  setIsFundModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  createReliefFundMutation: { mutate: (payload: Omit<DisasterFundDistribution, 'id'>) => void; isPending: boolean };

  isSettlementModalOpen: boolean;
  setIsSettlementModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  createSettlementMutation: { mutate: (payload: Omit<VulnerableSettlement, 'id'>) => void; isPending: boolean };
}

/**
 * Lazy-loaded modals for DisasterPage (Full-Screen CCTV Stream, Disaster Event,
 * Emergency Contact, Evacuation Shelter, Relief Inventory, Fund Release, and Risk Settlement).
 */
export const DisasterPageModals: React.FC<DisasterPageModalsProps> = ({
  selectedCamera,
  setSelectedCamera,
  cameraPingMutation,
  isEventModalOpen,
  setIsEventModalOpen,
  selectedEvent,
  setSelectedEvent,
  createEventMutation,
  updateEventMutation,
  isContactModalOpen,
  setIsContactModalOpen,
  createContactMutation,
  isShelterModalOpen,
  setIsShelterModalOpen,
  selectedShelter,
  setSelectedShelter,
  createShelterMutation,
  updateShelterMutation,
  isReliefModalOpen,
  setIsReliefModalOpen,
  createReliefItemMutation,
  isFundModalOpen,
  setIsFundModalOpen,
  createReliefFundMutation,
  isSettlementModalOpen,
  setIsSettlementModalOpen,
  createSettlementMutation,
}) => {
  return (
    <>
      {/* Full-Screen Camera Live Stream Modal */}
      {selectedCamera && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '900px',
              backgroundColor: '#0f172a',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
              border: '1px solid #334155',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '1rem 1.25rem',
                borderBottom: '1px solid #334155',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                color: '#ffffff',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Camera size={20} color="#a78bfa" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                    {selectedCamera.name} ({selectedCamera.cameraId})
                  </h3>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    स्थान: {selectedCamera.location} • प्रकार: {selectedCamera.type}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedCamera(null)}
                style={{
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  padding: '0.2rem 0.6rem',
                }}
              >
                ✕
              </button>
            </div>

            {/* Simulated Full Live Player */}
            <div
              style={{
                position: 'relative',
                height: '420px',
                backgroundColor: '#020617',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {/* Scanlines / Grid */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%)',
                  backgroundSize: '100% 4px',
                  pointerEvents: 'none',
                }}
              />

              {/* HUD Telemetry Elements */}
              <div style={{ position: 'absolute', top: '15px', left: '20px', color: '#ef4444', fontWeight: 700, fontFamily: 'monospace', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#ef4444', animation: 'pulse 1s infinite' }} />
                ● LIVE STREAM - {selectedCamera.cameraId}
              </div>

              <div style={{ position: 'absolute', top: '15px', right: '20px', color: '#38bdf8', fontFamily: 'monospace', fontSize: '0.85rem' }}>
                {new Date().toLocaleTimeString()} NPT
              </div>

              {/* Center Stream View */}
              <div style={{ textAlign: 'center', color: '#cbd5e1' }}>
                <div
                  style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    border: '2px solid rgba(255,255,255,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1rem',
                  }}
                >
                  <Video size={42} color="#a78bfa" />
                </div>
                <h4 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#f8fafc' }}>{selectedCamera.name}</h4>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.3rem' }}>
                  प्रोटोकल: RTSP/HLS Stream • इन्क्रिप्सन: AES-128
                </div>
                <div style={{ marginTop: '1rem', display: 'inline-block', padding: '0.3rem 0.8rem', borderRadius: '20px', backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#34d399', fontSize: '0.75rem', fontWeight: 700 }}>
                  ✓ क्यामेरा स्थिति: सक्रिय (Online Stream 1080p@30fps)
                </div>
              </div>

              {/* Bottom Stream Info */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '15px',
                  left: '20px',
                  right: '20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: 'monospace',
                  fontSize: '0.75rem',
                  color: '#94a3b8',
                }}
              >
                <span>CODEC: H.264 / AAC</span>
                <span>LATITUDE: {selectedCamera.latitude || '27.980'} • LONGITUDE: {selectedCamera.longitude || '85.752'}</span>
                <span>STATUS: ACTIVE_TRANSMITTING</span>
              </div>
            </div>

            {/* Modal Footer Controls */}
            <div
              style={{
                padding: '1rem 1.25rem',
                borderTop: '1px solid #334155',
                backgroundColor: '#0b1120',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.8rem',
              }}
            >
              <div style={{ display: 'flex', gap: '1.5rem', color: '#cbd5e1', fontSize: '0.85rem' }}>
                <div>
                  आजको AI भिजिटर: <strong style={{ color: '#a78bfa' }}>{selectedCamera.todayVisitorCount}</strong> जना
                </div>
                <div>
                  कुल संचित भिजिटर: <strong style={{ color: '#38bdf8' }}>{selectedCamera.totalVisitorCount}</strong> जना
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => {
                    cameraPingMutation.mutate({ cameraId: selectedCamera.cameraId, count: 10 });
                    setSelectedCamera(prev => prev ? { ...prev, todayVisitorCount: prev.todayVisitorCount + 10, totalVisitorCount: prev.totalVisitorCount + 10 } : null);
                  }}
                  className="dt-btn"
                  style={{ backgroundColor: '#7c3aed', color: '#ffffff', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  +१० AI भिजिटर सिमुलेट गर्नुहोस्
                </button>
                <button
                  onClick={() => setSelectedCamera(null)}
                  className="dt-btn"
                  style={{ backgroundColor: '#334155', color: '#ffffff', fontSize: '0.8rem' }}
                >
                  बन्द गर्नुहोस्
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* Disaster Event Modal */}
      <DisasterModal
        isOpen={isEventModalOpen}
        onClose={() => {
          setIsEventModalOpen(false);
          setSelectedEvent(null);
        }}
        onSubmit={(data) => {
          if (selectedEvent) {
            updateEventMutation.mutate({ id: selectedEvent.id!, data });
          } else {
            createEventMutation.mutate(data);
          }
        }}
        initialData={selectedEvent}
        isLoading={createEventMutation.isPending || updateEventMutation.isPending}
      />

      {/* Emergency Contact Modal */}
      <EmergencyContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSubmit={(data) => createContactMutation.mutate(data)}
        isLoading={createContactMutation.isPending}
      />

      {/* Add / Edit Shelter Modal */}
      <AddShelterModal
        isOpen={isShelterModalOpen}
        onClose={() => {
          setIsShelterModalOpen(false);
          setSelectedShelter(null);
        }}
        onSubmit={(data) => {
          if (selectedShelter?.id) {
            updateShelterMutation.mutate({ id: selectedShelter.id, data });
          } else {
            createShelterMutation.mutate(data);
          }
        }}
        initialData={selectedShelter}
        isLoading={createShelterMutation.isPending || updateShelterMutation.isPending}
      />

      {/* Modal 1: नयाँ राहत सामग्री जिन्सी प्रविष्टि फारम */}
      {isReliefModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)', padding: '1rem' }}>
          <div className="dt-card" style={{ width: '100%', maxWidth: '560px', backgroundColor: '#ffffff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#92400e', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Boxes size={20} color="#d97706" />
              <span>नयाँ आपतकालीन जिन्सी सामग्री दर्ता</span>
            </h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              createReliefItemMutation.mutate({
                itemName: fd.get('itemName') as string,
                category: fd.get('category') as any,
                quantity: Number(fd.get('quantity')),
                unit: fd.get('unit') as string,
                warehouseLocation: fd.get('warehouseLocation') as string,
                wardNumber: Number(fd.get('wardNumber')),
                condition: fd.get('condition') as any,
                lastUpdatedBs: '२०८३-०८-२७',
                contactPerson: fd.get('contactPerson') as string,
              });
            }} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>सामग्रीको नाम *</label>
                <input required name="itemName" placeholder="उदा. हेभी-ड्युटी त्रिपाल (Waterproof Tarpaulin)" className="dt-input" style={{ width: '100%' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>वर्ग (Category) *</label>
                  <select name="category" className="dt-select" style={{ width: '100%' }}>
                    <option value="shelter">अस्थायी आश्रय (त्रिपाल/टेन्ट)</option>
                    <option value="search_rescue">खोज तथा उद्धार सामग्री</option>
                    <option value="clothing">कम्बल तथा कपडा</option>
                    <option value="medical">स्वास्थ्य तथा प्राथमिक उपचार</option>
                    <option value="food">सुक्खा खाद्यान्न</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>सम्बन्धित वडा नं. *</label>
                  <select name="wardNumber" className="dt-select" style={{ width: '100%' }}>
                    {getTenantWardNumbers().map(w => <option key={w} value={w}>वडा नं. {w}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>मौज्दात परिमाण *</label>
                  <input required type="number" name="quantity" placeholder="उदा. १००" className="dt-input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>एकाइ (Unit) *</label>
                  <input required name="unit" placeholder="थान / सेट / किट / बण्डल" className="dt-input" style={{ width: '100%' }} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>भण्डारण गोदाम / स्थान *</label>
                  <input required name="warehouseLocation" placeholder="थाङपालधाप पालिका मुख्य गोदाम" className="dt-input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>मौज्दात अवस्था *</label>
                  <select name="condition" className="dt-select" style={{ width: '100%' }}>
                    <option value="good">उपलब्ध / तयारी (Good)</option>
                    <option value="needs_restock">थप मौज्दात आवश्यक (Low)</option>
                    <option value="damaged">क्षतिग्रस्त / मर्मत आवश्यक</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>जिम्मेवार अधिकृत / सम्पर्क</label>
                <input name="contactPerson" placeholder="नाम र पद वा फोन" className="dt-input" style={{ width: '100%' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem' }}>
                <button type="button" onClick={() => setIsReliefModalOpen(false)} className="dt-btn" style={{ backgroundColor: '#f1f5f9' }}>रद्द गर्नुहोस्</button>
                <button type="submit" className="dt-btn" style={{ backgroundColor: '#d97706', color: '#ffffff' }}>सुरक्षित गर्नुहोस्</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: नयाँ विपद् कोष राहत निकासा फारम */}
      {isFundModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)', padding: '1rem' }}>
          <div className="dt-card" style={{ width: '100%', maxWidth: '580px', backgroundColor: '#ffffff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#047857', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Coins size={20} color="#059669" />
              <span>नयाँ पालिका विपद् कोष राहत निकासा प्रविष्टि</span>
            </h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              createReliefFundMutation.mutate({
                disasterTitle: fd.get('disasterTitle') as string,
                wardNumber: Number(fd.get('wardNumber')),
                beneficiaryName: fd.get('beneficiaryName') as string,
                citizenshipNo: fd.get('citizenshipNo') as string,
                familyCount: Number(fd.get('familyCount') || 1),
                reliefType: fd.get('reliefType') as any,
                amountNPR: Number(fd.get('amountNPR')),
                distributionDateBs: fd.get('distributionDateBs') as string || '२०८३-०८-२७',
                disbursedByOfficer: fd.get('disbursedByOfficer') as string || 'विपद् अधिकृत',
                voucherNo: fd.get('voucherNo') as string || `VOUCH-${Date.now().toString().slice(-4)}`,
                status: 'वितरण सम्पन्न',
              });
            }} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>लाभार्थी नागरिकको नाम *</label>
                  <input required name="beneficiaryName" placeholder="उदा. राम बहादुर तामाङ" className="dt-input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>नागरिकता नम्बर</label>
                  <input name="citizenshipNo" placeholder="२७-०१-७२-*****" className="dt-input" style={{ width: '100%' }} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>सम्बन्धित वडा नं. *</label>
                  <select name="wardNumber" className="dt-select" style={{ width: '100%' }}>
                    {getTenantWardNumbers().map(w => <option key={w} value={w}>वडा नं. {w}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>परिवार सदस्य संख्या</label>
                  <input type="number" defaultValue={4} name="familyCount" className="dt-input" style={{ width: '100%' }} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>सम्बन्धित विपद् घटना *</label>
                <input required name="disasterTitle" placeholder="उदा. मानेखर्क पहिरो विस्थापित राहत" className="dt-input" style={{ width: '100%' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>राहत प्रकार *</label>
                  <select name="reliefType" className="dt-select" style={{ width: '100%' }}>
                    <option value="नगद राहत (DBT)">नगद राहत (DBT)</option>
                    <option value="खाद्यान्न सामग्री">खाद्यान्न सामग्री</option>
                    <option value="त्रिपाल/टेन्ट">त्रिपाल / टेन्ट सहयोग</option>
                    <option value="पुनर्स्थापना सहयोग">पुनर्स्थापना सहयोग</option>
                    <option value="घाइते उपचार सहयोग">घाइते उपचार सहयोग</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>निकासा रकम (रु.) *</label>
                  <input required type="number" name="amountNPR" placeholder="२५०००" className="dt-input" style={{ width: '100%' }} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>भौचर / चेक नम्बर</label>
                  <input name="voucherNo" placeholder="VOUCH-DIS-२०८१-००५" className="dt-input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>प्रमाणीकरण अधिकृत *</label>
                  <input name="disbursedByOfficer" placeholder="अधिकृतको नाम" defaultValue="नवराज पौडेल (विपद् अधिकृत)" className="dt-input" style={{ width: '100%' }} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem' }}>
                <button type="button" onClick={() => setIsFundModalOpen(false)} className="dt-btn" style={{ backgroundColor: '#f1f5f9' }}>रद्द गर्नुहोस्</button>
                <button type="submit" className="dt-btn" style={{ backgroundColor: '#059669', color: '#ffffff' }}>राहत सुरक्षित गर्नुहोस्</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: नयाँ जोखिमयुक्त बस्ती दर्ता फारम */}
      {isSettlementModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)', padding: '1rem' }}>
          <div className="dt-card" style={{ width: '100%', maxWidth: '580px', backgroundColor: '#ffffff', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#4338ca', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <ShieldCheck size={20} color="#4f46e5" />
              <span>नयाँ जोखिमयुक्त बस्ती दर्ता तथा योजना</span>
            </h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              createSettlementMutation.mutate({
                settlementName: fd.get('settlementName') as string,
                wardNumber: Number(fd.get('wardNumber')),
                hazardType: fd.get('hazardType') as any,
                riskLevel: fd.get('riskLevel') as any,
                atRiskHouseholds: Number(fd.get('atRiskHouseholds')),
                atRiskPopulation: Number(fd.get('atRiskPopulation')),
                resettlementPriority: fd.get('resettlementPriority') as any,
                safeShelterName: fd.get('safeShelterName') as string,
                focalPerson: fd.get('focalPerson') as string,
                focalPersonPhone: fd.get('focalPersonPhone') as string,
              });
            }} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>बस्ती / टोलको नाम *</label>
                  <input required name="settlementName" placeholder="उदा. मानेखर्क भिरालो बस्ती" className="dt-input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>वडा नं. *</label>
                  <select name="wardNumber" className="dt-select" style={{ width: '100%' }}>
                    {getTenantWardNumbers().map(w => <option key={w} value={w}>वडा नं. {w}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>विपद् जोखिम प्रकार *</label>
                  <select name="hazardType" className="dt-select" style={{ width: '100%' }}>
                    <option value="पहिरो (Landslide)">पहिरो (Landslide)</option>
                    <option value="बाढी/कटान (Flood)">बाढी/कटान (Flood)</option>
                    <option value="हिमपात/हिमपहिरो (Snow)">हिमपात/हिमपहिरो (Snow)</option>
                    <option value="डढेलो (Wildfire)">डढेलो (Wildfire)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>जोखिम स्तर *</label>
                  <select name="riskLevel" className="dt-select" style={{ width: '100%' }}>
                    <option value="अति उच्च">अति उच्च (Critical)</option>
                    <option value="उच्च">उच्च (High)</option>
                    <option value="मध्यम">मध्यम (Medium)</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>जोखिममा रहेका घरधुरी *</label>
                  <input required type="number" name="atRiskHouseholds" placeholder="उदा. ३५" className="dt-input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>अनुमानित कुल नागरिक *</label>
                  <input required type="number" name="atRiskPopulation" placeholder="उदा. १६०" className="dt-input" style={{ width: '100%' }} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>स्थानान्तरण प्राथमिकता / रणनीति *</label>
                <select name="resettlementPriority" className="dt-select" style={{ width: '100%' }}>
                  <option value="तत्काल सुरक्षित स्थानान्तरण">तत्काल सुरक्षित स्थानान्तरण (Urgent Evacuation)</option>
                  <option value="तटबन्धन/रोकथाम निर्माण">तटबन्धन तथा रोकथाम संरचना निर्माण</option>
                  <option value="पूर्वतयारी तथा सतर्कता">पूर्वतयारी, निगरानी तथा सतर्कता</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>तोकिएको सुरक्षित आश्रयस्थल</label>
                <input name="safeShelterName" placeholder="उदा. मानेखर्क सामुदायिक भवन तथा मा.वि." className="dt-input" style={{ width: '100%' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>सम्पर्क व्यक्ति (Focal Person)</label>
                  <input name="focalPerson" placeholder="नाम र पद" className="dt-input" style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.2rem' }}>सम्पर्क मोबाइल नं.</label>
                  <input name="focalPersonPhone" placeholder="९८४१******" className="dt-input" style={{ width: '100%' }} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem' }}>
                <button type="button" onClick={() => setIsSettlementModalOpen(false)} className="dt-btn" style={{ backgroundColor: '#f1f5f9' }}>रद्द गर्नुहोस्</button>
                <button type="submit" className="dt-btn" style={{ backgroundColor: '#4f46e5', color: '#ffffff' }}>जोखिम बस्ती दर्ता गर्नुहोस्</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
