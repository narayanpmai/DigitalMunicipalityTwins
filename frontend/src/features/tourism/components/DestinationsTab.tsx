import React, { Suspense, lazy, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { tourismApi } from '../../../api/tourism';
import type { Destination } from '../../../api/tourism';
import {
  Mountain,
  Calendar,
  Clock,
  Sparkles,
  Search,
  Edit,
  Trash2,
  Plus,
  MapPin,
  Eye,
  ExternalLink,
  X,
} from 'lucide-react';

const AddDestinationModal = lazy(() =>
  import('./AddDestinationModal').then((m) => ({ default: m.AddDestinationModal }))
);

const CATEGORY_LABELS: Record<string, string> = {
  lake: 'पवित्र कुण्ड / ताल / झरना',
  peak: 'हिमशिखर / डाँडा / भ्युपोइन्ट',
  temple: 'मन्दिर, गुम्बा तथा सम्पदा',
  cave: 'प्राकृतिक गुफा / शिला',
};

const WARD_OPTIONS = [
  { value: '1', label: 'वडा नं. १ (बाँसखर्क)' },
  { value: '2', label: 'वडा नं. २ (बरुवा)' },
  { value: '3', label: 'वडा नं. ३ (भोताङ)' },
  { value: '4', label: 'वडा नं. ४ (थाङपालकोट)' },
  { value: '5', label: 'वडा नं. ५ (गुन्सा)' },
  { value: '6', label: 'वडा नं. ६ (थाङपालधाप)' },
  { value: '7', label: 'वडा नं. ७ (भोटेनाम्लाङ)' },
  { value: '8', label: 'वडा नं. ८ (लाँगर्चे)' },
];

const toNepaliNum = (val: number | string | undefined | null): string => {
  if (val === undefined || val === null || val === '') return '०';
  return String(val).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[parseInt(d, 10)]);
};

const parseHighlights = (raw: any): string[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return raw.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
};

export const DestinationsTab: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedWard, setSelectedWard] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [destinationToEdit, setDestinationToEdit] = useState<Destination | null>(null);
  const [detailItem, setDetailItem] = useState<Destination | null>(null);

  const queryClient = useQueryClient();
  const { confirm, confirmModal } = useConfirm();

  const deleteMutation = useMutation({
    mutationFn: (id: string) => tourismApi.deleteDestination(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tourism-destinations'] });
      queryClient.invalidateQueries({ queryKey: ['tourism-stats'] });
      toast.success('गन्तव्य सफलतापूर्वक हटाइयो।');
    },
    onError: () => {
      toast.error('गन्तव्य हटाउन सकिएन।');
    },
  });

  const { data: destinations = [], isLoading } = useQuery({
    queryKey: ['tourism-destinations'],
    queryFn: () => tourismApi.getDestinations(),
  });

  const filtered = destinations.filter((item: Destination) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (item.name || '').toLowerCase().includes(q) ||
      (item.nameEn || '').toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q);
    const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesWard = selectedWard === 'all' || String(item.wardNo) === selectedWard;
    return matchesSearch && matchesCat && matchesWard;
  });

  const hasFilters = Boolean(searchTerm.trim() || selectedCategory !== 'all' || selectedWard !== 'all');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* Official Nepal Gov Filter Toolbar */}
      <div className="gov-dest-toolbar">
        <div className="gov-dest-search">
          <Search size={16} className="gov-dest-search-icon" />
          <input
            type="text"
            className="dt-input"
            style={{ paddingLeft: '34px', width: '100%' }}
            placeholder="धार्मिक वा पर्यटकीय गन्तव्य, विवरण खोज्नुहोस्..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="dt-select"
          value={selectedWard}
          onChange={(e) => setSelectedWard(e.target.value)}
          aria-label="वडा अनुसार छान्नुहोस्"
        >
          <option value="all">सबै वडा (१–८)</option>
          {WARD_OPTIONS.map((w) => (
            <option key={w.value} value={w.value}>
              {w.label}
            </option>
          ))}
        </select>

        <select
          className="dt-select"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="श्रेणी अनुसार छान्नुहोस्"
        >
          <option value="all">सबै प्रकार (All Categories)</option>
          <option value="lake">पवित्र कुण्ड / ताल / झरना</option>
          <option value="peak">हिमशिखर / डाँडा / भ्युपोइन्ट</option>
          <option value="temple">मन्दिर, गुम्बा तथा सम्पदा</option>
          <option value="cave">प्राकृतिक गुफा / शिला</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setDestinationToEdit(null);
            setIsModalOpen(true);
          }}
          className="dt-btn-primary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.6rem 1.15rem',
            whiteSpace: 'nowrap',
            background: '#003893',
          }}
        >
          <Plus size={16} /> नयाँ गन्तव्य
        </button>
      </div>

      {/* Result Count Bar */}
      <div className="gov-dest-count-bar">
        <div className="gov-dest-count-pill">
          <MapPin size={14} color="#DC143C" />
          <span>
            कुल {toNepaliNum(destinations.length)} गन्तव्यमध्ये {toNepaliNum(filtered.length)} देखाइएको
          </span>
        </div>
        {hasFilters && (
          <button
            type="button"
            className="gov-dest-reset-btn"
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('all');
              setSelectedWard('all');
            }}
          >
            फिल्टर हटाउनुहोस्
          </button>
        )}
      </div>

      {/* Cards Grid */}
      {isLoading ? (
        <div className="dt-card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          धार्मिक तथा पर्यटकीय गन्तव्यहरू लोड हुँदैछन्...
        </div>
      ) : filtered.length === 0 ? (
        <div className="dt-card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          खोजिएको मापदण्ड अनुसार कुनै गन्तव्य फेला परेन।
        </div>
      ) : (
        <div className="gov-dest-grid">
          {filtered.map((dest: Destination) => {
            const hl = parseHighlights(dest.highlights);
            const catLabel = CATEGORY_LABELS[dest.category] || dest.category || 'पर्यटकीय गन्तव्य';
            return (
              <article key={dest.id} className="gov-dest-card">
                <div className="gov-dest-media">
                  <img
                    src={dest.imageUrl || '/uploads/tourism/pdf_dest_03_obj69.jpg'}
                    alt={dest.name}
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/uploads/tourism/pdf_dest_03_obj69.jpg';
                    }}
                  />
                  <span className="gov-dest-cat-badge">{catLabel}</span>
                  {dest.altitudeMeters ? (
                    <span className="gov-dest-alt-badge">
                      <Mountain size={12} />
                      <span>{toNepaliNum(dest.altitudeMeters)} मि.</span>
                    </span>
                  ) : null}
                  <span className="gov-dest-ward-badge">वडा नं. {toNepaliNum(dest.wardNo)}</span>
                </div>

                <div className="gov-dest-body">
                  <h3 className="gov-dest-name">{dest.name}</h3>
                  {dest.nameEn && <div className="gov-dest-name-en">{dest.nameEn}</div>}
                  <p className="gov-dest-desc">{dest.description}</p>

                  <div className="gov-dest-meta">
                    <div className="gov-dest-meta-row">
                      <Calendar size={14} color="#003893" />
                      <span>
                        उत्कृष्ट मौसम: <strong>{dest.bestSeason || 'बाह्रै महिना'}</strong>
                      </span>
                    </div>
                    <div className="gov-dest-meta-row">
                      <Clock size={14} color="#DC143C" />
                      <span>
                        पहुँच / समय: <strong>{dest.trekDuration || 'सडक / पैदल पहुँच'}</strong>
                      </span>
                    </div>
                  </div>

                  {hl.length > 0 && (
                    <div className="gov-dest-highlights">
                      {hl.slice(0, 4).map((h, i) => (
                        <span key={i} className="gov-dest-chip">
                          <Sparkles size={10} /> {h}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="gov-dest-actions">
                    <button
                      type="button"
                      className="gov-dest-btn-detail"
                      onClick={() => setDetailItem(dest)}
                    >
                      <Eye size={15} />
                      <span>विस्तृत विवरण</span>
                    </button>
                    <button
                      type="button"
                      className="gov-dest-btn-icon"
                      onClick={() => window.open(`/facilities/${dest.id}`, '_blank')}
                      title="सार्वजनिक प्रोफाइल पृष्ठ खोल्नुहोस्"
                      style={{ background: '#EFF6FF', color: '#003893', border: '1px solid #BFDBFE' }}
                    >
                      <ExternalLink size={15} />
                    </button>
                    <button
                      type="button"
                      className="gov-dest-btn-icon"
                      onClick={() => {
                        setDestinationToEdit(dest);
                        setIsModalOpen(true);
                      }}
                      title="सम्पादन गर्नुहोस्"
                      style={{ background: '#FFFBEB', color: '#D97706', border: '1px solid #FDE68A' }}
                    >
                      <Edit size={15} />
                    </button>
                    <button
                      type="button"
                      className="gov-dest-btn-icon"
                      onClick={async () => {
                        if (
                          await confirm({
                            title: 'गन्तव्य हटाउने पुष्टि',
                            message: 'के तपाईं यो गन्तव्य मेटाउन निश्चित हुनुहुन्छ?',
                            tone: 'danger',
                            confirmText: 'मेटाउनुहोस्',
                          })
                        ) {
                          if (dest.id) deleteMutation.mutate(dest.id);
                        }
                      }}
                      title="मेटाउनुहोस्"
                      style={{ background: '#FEF2F2', color: '#DC143C', border: '1px solid #FECACA' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Official Detail Modal */}
      {detailItem && (
        <div className="gov-dest-modal-backdrop" onClick={() => setDetailItem(null)}>
          <div className="gov-dest-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ position: 'relative' }}>
              <img
                src={detailItem.imageUrl || '/uploads/tourism/pdf_dest_03_obj69.jpg'}
                alt={detailItem.name}
                className="gov-dest-modal-img"
              />
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                aria-label="बन्द गर्नुहोस्"
                style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  border: 'none',
                  background: 'rgba(15, 23, 42, 0.78)',
                  color: '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={18} />
              </button>
              <span className="gov-dest-ward-badge" style={{ bottom: '12px', left: '14px' }}>
                वडा नं. {toNepaliNum(detailItem.wardNo)}
              </span>
              {detailItem.altitudeMeters ? (
                <span className="gov-dest-alt-badge" style={{ bottom: '12px', top: 'auto', right: '14px' }}>
                  <Mountain size={13} /> {toNepaliNum(detailItem.altitudeMeters)} मिटर
                </span>
              ) : null}
            </div>

            <div style={{ padding: '1.35rem 1.5rem 1.5rem' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#DC143C', marginBottom: '0.25rem' }}>
                {CATEGORY_LABELS[detailItem.category] || detailItem.category}
              </div>
              <h2 style={{ margin: '0 0 0.2rem', fontSize: '1.35rem', fontWeight: 800, color: '#003893' }}>
                {detailItem.name}
              </h2>
              {detailItem.nameEn && (
                <div style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: '1rem' }}>{detailItem.nameEn}</div>
              )}

              <p style={{ fontSize: '0.93rem', lineHeight: 1.75, color: '#1e293b', margin: '0 0 1.15rem' }}>
                {detailItem.description}
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '0.75rem',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                  marginBottom: '1rem',
                  fontSize: '0.84rem',
                }}
              >
                <div>
                  <span style={{ color: '#64748b' }}>उत्कृष्ट मौसम:</span>{' '}
                  <strong>{detailItem.bestSeason || 'बाह्रै महिना'}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b' }}>पहुँच / समय:</span>{' '}
                  <strong>{detailItem.trekDuration || 'सडक / पैदल पहुँच'}</strong>
                </div>
              </div>

              <div className="gov-dest-highlights" style={{ marginBottom: '1.25rem' }}>
                {parseHighlights(detailItem.highlights).map((h, i) => (
                  <span key={i} className="gov-dest-chip">
                    <Sparkles size={11} /> {h}
                  </span>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button
                  type="button"
                  onClick={() => window.open(`/facilities/${detailItem.id}`, '_blank')}
                  style={{
                    background: '#003893',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.55rem 1rem',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <ExternalLink size={15} /> पूर्ण प्रोफाइल पृष्ठ
                </button>
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  style={{
                    background: '#F1F5F9',
                    color: '#334155',
                    border: '1px solid #CBD5E1',
                    borderRadius: '8px',
                    padding: '0.55rem 1rem',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  बन्द गर्नुहोस्
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Suspense fallback={null}>
        {isModalOpen && (
          <AddDestinationModal
            isOpen={isModalOpen}
            destinationToEdit={destinationToEdit}
            onClose={() => {
              setIsModalOpen(false);
              setDestinationToEdit(null);
            }}
          />
        )}
      </Suspense>
      {confirmModal}
    </div>
  );
};
