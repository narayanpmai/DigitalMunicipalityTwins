import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api/client';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { DataTable, Modal, StatusBadge, type DataTableColumn } from '../../../components/common';

interface EngineerProfile {
  id: string;
  fullName: string;
  licenseNo: string;
  consultancyName: string;
  specialization: string;
  contactPhone: string;
  email: string;
  photoUrl: string;
  status: string;
}

export const EngineersManagementTab: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState<Partial<EngineerProfile>>({
    fullName: '',
    licenseNo: '',
    consultancyName: '',
    specialization: 'Civil',
    contactPhone: '',
    email: '',
    status: 'active'
  });

  const { data: engineers = [], isLoading } = useQuery<EngineerProfile[]>({
    queryKey: ['engineers'],
    queryFn: async () => {
      const res = await api.get('/engineers');
      // @ts-ignore
      return res.data || res || [];
    },
  });

  const addMutation = useMutation({
    mutationFn: async (newEng: Partial<EngineerProfile>) => {
      return api.post('/engineers', newEng);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['engineers'] });
      setShowAddModal(false);
      toast.success('इन्जिनियर सफलतापूर्वक थपियो!');
      setFormData({
        fullName: '',
        licenseNo: '',
        consultancyName: '',
        specialization: 'Civil',
        contactPhone: '',
        email: '',
        status: 'active'
      });
    },
    onError: () => toast.error('इन्जिनियर थप्न असफल भयो।'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addMutation.mutate(formData);
  };

  const filteredEngineers = Array.isArray(engineers) 
    ? engineers.filter(e => e.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || e.licenseNo?.includes(searchTerm))
    : [];

  return (
    <div style={{ marginTop: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
          इजाजतप्राप्त इन्जिनियर रोस्टर व्यवस्थापन
        </h2>
        <button
          onClick={() => setShowAddModal(true)}
          style={{
            padding: '0.75rem 1.5rem',
            background: '#312e81',
            color: '#fff',
            borderRadius: '8px',
            border: 'none',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <Plus size={18} /> नयाँ इन्जिनियर थप्नुहोस्
        </button>
      </div>
      
      <div style={{ padding: '2rem', background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
        <p style={{ color: '#64748b', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
          पालिकाको आधिकारिक वेबसाइटमा देखिने इन्जिनियर तथा कन्सल्टेन्सीहरूको विवरण यहाँबाट व्यवस्थापन गर्न सकिन्छ।
        </p>

        {/* Search */}
        <div style={{ marginBottom: '1.5rem', position: 'relative', maxWidth: '400px' }}>
          <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)' }} />
          <input 
            type="text"
            placeholder="नाम वा लाइसेन्स नं. खोज्नुहोस्..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 2.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', outline: 'none' }}
          />
        </div>

        {/* Responsive DataTable (converts to cards on mobile) */}
        <DataTable<EngineerProfile>
          loading={isLoading}
          data={filteredEngineers}
          mobileCards
          emptyTitle="कुनै इन्जिनियर रेकर्ड फेला परेन।"
          emptyDescription="नयाँ इन्जिनियर दर्ता गर्न माथिको बटन प्रयोग गर्नुहोस्।"
          rowKey={(eng, idx) => eng.id || idx}
          columns={[
            {
              key: 'fullName',
              header: 'नाम',
              render: (eng) => <span style={{ fontWeight: 700, color: '#1e293b' }}>{eng.fullName}</span>,
            },
            {
              key: 'licenseNo',
              header: 'लाइसेन्स नं.',
              render: (eng) => (
                <span style={{ background: '#f1f5f9', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.84rem', fontWeight: 600 }}>
                  {eng.licenseNo}
                </span>
              ),
            },
            {
              key: 'consultancyName',
              header: 'कन्सल्टेन्सी / संस्था',
              render: (eng) => (
                <div>
                  <div>{eng.consultancyName || '-'}</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{eng.specialization}</div>
                </div>
              ),
            },
            {
              key: 'contactPhone',
              header: 'सम्पर्क',
              render: (eng) => (
                <div>
                  <div>{eng.contactPhone}</div>
                  {eng.email && <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{eng.email}</div>}
                </div>
              ),
            },
            {
              key: 'status',
              header: 'स्थिति',
              render: (eng) => (
                <StatusBadge
                  dot
                  size="sm"
                  tone={eng.status === 'active' ? 'success' : 'warning'}
                  label={eng.status === 'active' ? 'सक्रिय' : 'निष्क्रिय'}
                />
              ),
            },
            {
              key: 'actions',
              header: 'कार्य',
              align: 'right',
              render: (eng) => (
                <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    aria-label={`${eng.fullName} सम्पादन गर्नुहोस्`}
                    style={{ border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff', cursor: 'pointer', color: '#2563eb', padding: '0.4rem', minWidth: '34px', minHeight: '34px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    title="Edit"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label={`${eng.fullName} मेटाउनुहोस्`}
                    style={{ border: '1px solid #fecaca', borderRadius: '6px', background: '#fef2f2', cursor: 'pointer', color: '#dc2626', padding: '0.4rem', minWidth: '34px', minHeight: '34px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ),
            },
          ] as DataTableColumn<EngineerProfile>[]}
        />
      </div>

      {/* Add Modal (shared accessible Modal with mobile-stacking grid) */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="नयाँ इन्जिनियर थप्नुहोस्"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              style={{ padding: '0.65rem 1.25rem', minHeight: '42px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 600, cursor: 'pointer', color: '#475569' }}
            >
              रद्द गर्नुहोस्
            </button>
            <button
              type="submit"
              form="add-engineer-form"
              disabled={addMutation.isPending}
              style={{ padding: '0.65rem 1.25rem', minHeight: '42px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 600, cursor: addMutation.isPending ? 'not-allowed' : 'pointer' }}
            >
              {addMutation.isPending ? 'थपिँदैछ...' : 'सुरक्षित गर्नुहोस्'}
            </button>
          </>
        }
      >
        <form id="add-engineer-form" onSubmit={handleSubmit}>
          <div className="dt-responsive-grid-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>पूरा नाम *</label>
              <input required type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} style={{ width: '100%', minHeight: '42px', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>लाइसेन्स नं. *</label>
              <input required type="text" value={formData.licenseNo} onChange={e => setFormData({...formData, licenseNo: e.target.value})} style={{ width: '100%', minHeight: '42px', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>विषय (Specialization) *</label>
              <select required value={formData.specialization} onChange={e => setFormData({...formData, specialization: e.target.value})} style={{ width: '100%', minHeight: '42px', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                <option value="Civil">Civil</option>
                <option value="Architecture">Architecture</option>
                <option value="Electrical">Electrical</option>
                <option value="Structural">Structural</option>
              </select>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>कन्सल्टेन्सीको नाम</label>
              <input type="text" value={formData.consultancyName} onChange={e => setFormData({...formData, consultancyName: e.target.value})} style={{ width: '100%', minHeight: '42px', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>सम्पर्क नम्बर *</label>
              <input required type="text" value={formData.contactPhone} onChange={e => setFormData({...formData, contactPhone: e.target.value})} style={{ width: '100%', minHeight: '42px', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>इमेल ठेगाना</label>
              <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} style={{ width: '100%', minHeight: '42px', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>स्थिति</label>
              <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} style={{ width: '100%', minHeight: '42px', padding: '0.65rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                <option value="active">Active (सक्रिय)</option>
                <option value="inactive">Inactive (निष्क्रिय)</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
