import React from 'react';
import { Link } from 'react-router-dom';
import { useTenant } from '../../context/TenantContext';
import { isPanchpokhariTenant } from '../../api/client';
import { Phone, Mail, MapPin, Clock, ExternalLink, Smartphone, ShieldAlert } from 'lucide-react';

export const GovPublicFooter: React.FC = () => {
  const { settings, tenantId, isPathAllowed } = useTenant();
  const palikaName = settings?.palika_name || (isPanchpokhariTenant(tenantId) ? 'पाँचपोखरी थाङपाल गाउँपालिका' : 'स्थानीय तह डिजिटल प्रणाली');
  const isMunicipality = palikaName.includes('नगरपालिका') && !palikaName.includes('गाउँपालिका');
  const officeTitle =
    settings?.office_title && (!isMunicipality || !settings.office_title.includes('गाउँ'))
      ? settings.office_title
      : isMunicipality
      ? 'नगर कार्यपालिकाको कार्यालय'
      : 'गाउँकार्यपालिकाको कार्यालय';

  return (
    <footer
      style={{
        marginTop: '2.5rem',
        fontSize: '0.9rem',
        borderTop: '1px solid #e2e8f0',
      }}
    >
      {/* ── TIER 1: LIGHT UPPER FOOTER (Matches Official gov.np) ─────────────── */}
      <div style={{ backgroundColor: '#f8fafc', color: '#1e293b', borderBottom: '1px solid #e2e8f0' }}>
        <div
          className="gov-container"
          style={{
            padding: '2.25rem 1.25rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '2rem',
          }}
        >
          {/* Column 1: Contact Address */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.9rem' }}>
              <img
                src={settings?.emblem_url || '/emblem-of-nepal.png'}
                alt="निशान छाप"
                style={{ width: '50px', height: '50px', objectFit: 'contain' }}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: '1.12rem', color: '#264F8B' }}>{palikaName}</div>
                <div style={{ fontSize: '0.84rem', color: '#475569', fontWeight: 500 }}>{officeTitle}</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', color: '#334155', fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <MapPin size={16} style={{ flexShrink: 0, marginTop: '3px', color: '#CC1424' }} />
                <span>{settings?.address || settings?.location || settings?.province || 'नेपाल'}</span>
              </div>
              {settings?.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Phone size={15} style={{ flexShrink: 0, color: '#CC1424' }} />
                  <span>फोन: {settings.phone}{settings?.fax ? ` | फ्याक्स: ${settings.fax}` : ''}</span>
                </div>
              )}
              {settings?.email && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Mail size={15} style={{ flexShrink: 0, color: '#CC1424' }} />
                  <span>{settings.email}</span>
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Citizen Links */}
          <div>
            <h4 style={{ color: '#0f172a', fontWeight: 700, fontSize: '1.08rem', marginBottom: '0.75rem' }}>
              नागरिक अनलाइन सेवाहरू
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.42rem' }}>
              {[
                { to: '/citizen-services', label: 'अनलाइन ई-सिफारिस (e-Sifarish)' },
                { to: '/badapatra', label: 'डिजिटल नागरिक बडापत्र' },
                { to: '/ebps', label: 'अनलाइन घर-नक्सा पास (e-BPS)' },
                { to: '/revenue', label: 'स्थानीय कर तथा राजस्व (e-Tax)' },
                { to: '/complaints', label: 'हेल्लो मेयर / गुनासो दर्ता' },
                { to: '/civic-feed', label: 'नागरिक चौतारी तथा सामाजिक संवाद' },
              ].filter((l) => isPathAllowed(l.to)).map((l) => (
                <li key={l.to}>
                  <Link to={l.to} style={{ color: '#1e293b', textDecoration: 'none', fontSize: '0.92rem', fontWeight: 600 }}>
                    ▪ {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Transparency & Digital Twin */}
          <div>
            <h4 style={{ color: '#0f172a', fontWeight: 700, fontSize: '1.08rem', marginBottom: '0.75rem' }}>
              महत्त्वपूर्ण लिङ्कहरू
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.42rem' }}>
              {[
                { to: '/gis-map', label: 'एकीकृत 3D / GIS डिजिटल नक्सा' },
                { to: '/projects', label: 'वार्षिक योजना तथा विकास बजेट' },
                { to: '/open-data', label: 'खुला तथ्याङ्क पोर्टल (Open Data)' },
                { to: '/progress-reports', label: '३३ विषयगत प्रगति प्रतिवेदन' },
                { to: '/public-report', label: 'एक-पृष्ठ समग्र प्रतिवेदन (One-Pager)' },
                { to: '/ai-assistant', label: 'AI डिजिटल सहायक (NLP)' },
              ].filter((l) => isPathAllowed(l.to)).map((l) => (
                <li key={l.to}>
                  <Link to={l.to} style={{ color: '#1e293b', textDecoration: 'none', fontSize: '0.92rem', fontWeight: 600 }}>
                    ▪ {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── TIER 2: SOLID #264F8B LOWER FOOTER (Office Hours & SOS) ──────────── */}
      <div style={{ backgroundColor: '#264F8B', color: '#ffffff' }}>
        <div
          className="gov-container"
          style={{
            padding: '1.5rem 1.25rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1.5rem',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Clock size={15} /> कार्यालय समय
            </div>
            <div style={{ fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.55 }}>
              कार्तिक १६ देखि फाल्गुन १५ सम्म (०९:००–१६:००) | फाल्गुन १६ देखि कार्तिक १५ सम्म (०९:००–१७:००)
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(60px, 1fr))', gap: '0.45rem' }}>
            <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.22)', borderRadius: '6px', padding: '0.35rem 0.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: '#e2e8f0' }}>प्रहरी</div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{settings?.emergency_police || '१००'}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.22)', borderRadius: '6px', padding: '0.35rem 0.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: '#e2e8f0' }}>एम्बुलेन्स</div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{settings?.emergency_ambulance || '१०२'}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.22)', borderRadius: '6px', padding: '0.35rem 0.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: '#e2e8f0' }}>दमकल</div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{settings?.emergency_fire || '१०१'}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.22)', borderRadius: '6px', padding: '0.35rem 0.5rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: '#e2e8f0' }}>विपद्</div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{settings?.emergency_disaster || '११४४'}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', justifyContent: 'flex-start' }}>
            <Link
              to="/pwa"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: 'transparent',
                border: '1px solid rgba(255,255,255,0.65)',
                color: '#ffffff',
                padding: '0.4rem 0.85rem',
                borderRadius: '6px',
                fontSize: '0.82rem',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <Smartphone size={14} /> मोबाइल एप (PWA)
            </Link>
            {settings?.website && (
              <a
                href={settings.website}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.35)',
                  color: '#ffffff',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '6px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={13} /> आधिकारिक वेबसाइट
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div style={{ backgroundColor: '#1C3B6A', padding: '0.72rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.14)' }}>
        <div className="gov-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.78rem', color: '#DBEAFE' }}>
          <span>© सर्वाधिकार सुरक्षित {palikaName} • {officeTitle}</span>
          <span style={{ fontWeight: 600, color: '#FFFFFF' }}>
            Created By Narayan Chhetri
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <ShieldAlert size={13} color="#fde68a" />
            स्थानीय सरकार एकीकृत प्रणाली v3.0 • Municipal Digital Twins
          </span>
        </div>
      </div>
    </footer>
  );
};
