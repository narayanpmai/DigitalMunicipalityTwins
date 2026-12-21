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
        backgroundColor: '#2460B9',
        color: '#f1f5f9',
        borderTop: '4px solid #DC143C',
        marginTop: '2.5rem',
        fontSize: '0.85rem',
      }}
    >
      <div
        className="gov-container"
        style={{
          padding: '2.5rem 1.25rem 2rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '2rem',
        }}
      >
        {/* Column 1: Contact Info */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', marginBottom: '0.9rem' }}>
            <img
              src={settings?.emblem_url || '/emblem-of-nepal.png'}
              alt="निशान छाप"
              style={{ width: '44px', height: '44px', objectFit: 'contain' }}
            />
            <div>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: '#ffffff' }}>{palikaName}</div>
              <div style={{ fontSize: '0.76rem', color: '#93c5fd', fontWeight: 600 }}>{officeTitle}</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', color: '#cbd5e1', fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.45rem' }}>
              <MapPin size={15} style={{ flexShrink: 0, marginTop: '2px', color: '#f87171' }} />
              <span>{settings?.address || settings?.location || settings?.province || 'नेपाल'}</span>
            </div>
            {settings?.phone && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Phone size={14} style={{ flexShrink: 0, color: '#38bdf8' }} />
                <span>फोन: {settings.phone}{settings?.fax ? ` | फ्याक्स: ${settings.fax}` : ''}</span>
              </div>
            )}
            {settings?.email && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Mail size={14} style={{ flexShrink: 0, color: '#34d399' }} />
                <span>{settings.email}</span>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.45rem' }}>
              <Clock size={14} style={{ flexShrink: 0, marginTop: '2px', color: '#fbbf24' }} />
              <span>कार्यालय समय: कार्तीक १६ देखी फाल्गुन १५ सम्म (०९–४), फाल्गुन १६ देखी कार्तीक १५ सम्म (०९–५)</span>
            </div>
          </div>
        </div>

        {/* Column 2: Citizen Links */}
        <div>
          <h4 style={{ color: '#ffffff', fontWeight: 800, fontSize: '0.92rem', marginBottom: '0.85rem', borderBottom: '1px solid rgba(255,255,255,0.18)', paddingBottom: '0.4rem' }}>
            नागरिक अनलाइन सेवाहरू
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {[
              { to: '/citizen-services', label: 'अनलाइन ई-सिफारिस (e-Sifarish)' },
              { to: '/badapatra', label: 'डिजिटल नागरिक बडापत्र' },
              { to: '/ebps', label: 'अनलाइन घर-नक्सा पास (e-BPS)' },
              { to: '/revenue', label: 'स्थानीय कर तथा राजस्व (e-Tax)' },
              { to: '/complaints', label: 'हेल्लो मेयर / गुनासो दर्ता' },
              { to: '/civic-feed', label: 'नागरिक चौतारी तथा सामाजिक संवाद' },
            ].filter((l) => isPathAllowed(l.to)).map((l) => (
              <li key={l.to}>
                <Link to={l.to} style={{ color: '#cbd5e1', textDecoration: 'none', fontSize: '0.82rem' }}>
                  › {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Transparency & Digital Twin */}
        <div>
          <h4 style={{ color: '#ffffff', fontWeight: 800, fontSize: '0.92rem', marginBottom: '0.85rem', borderBottom: '1px solid rgba(255,255,255,0.18)', paddingBottom: '0.4rem' }}>
            सुशासन र डिजिटल ट्विन
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {[
              { to: '/gis-map', label: 'एकीकृत 3D / GIS डिजिटल नक्सा' },
              { to: '/projects', label: 'वार्षिक योजना तथा विकास बजेट' },
              { to: '/open-data', label: 'खुला तथ्याङ्क पोर्टल (Open Data)' },
              { to: '/progress-reports', label: '३३ विषयगत प्रगति प्रतिवेदन' },
              { to: '/public-report', label: 'एक-पृष्ठ समग्र प्रतिवेदन (One-Pager)' },
              { to: '/ai-assistant', label: 'AI डिजिटल सहायक (NLP)' },
            ].filter((l) => isPathAllowed(l.to)).map((l) => (
              <li key={l.to}>
                <Link to={l.to} style={{ color: '#cbd5e1', textDecoration: 'none', fontSize: '0.82rem' }}>
                  › {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 4: Emergency & Quick Info */}
        <div>
          <h4 style={{ color: '#ffffff', fontWeight: 800, fontSize: '0.92rem', marginBottom: '0.85rem', borderBottom: '1px solid rgba(255,255,255,0.18)', paddingBottom: '0.4rem' }}>
            आपतकालीन सम्पर्क (SOS)
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.9rem' }}>
            <div style={{ background: 'rgba(220, 20, 60, 0.22)', border: '1px solid rgba(248, 113, 113, 0.45)', borderRadius: '6px', padding: '0.45rem 0.6rem' }}>
              <div style={{ fontSize: '0.7rem', color: '#fecaca' }}>प्रहरी (Police)</div>
              <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '0.88rem' }}>{settings?.emergency_police || '१००'}</div>
            </div>
            <div style={{ background: 'rgba(16, 185, 129, 0.2)', border: '1px solid rgba(52, 211, 153, 0.4)', borderRadius: '6px', padding: '0.45rem 0.6rem' }}>
              <div style={{ fontSize: '0.7rem', color: '#a7f3d0' }}>एम्बुलेन्स</div>
              <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '0.88rem' }}>{settings?.emergency_ambulance || '१०२'}</div>
            </div>
            <div style={{ background: 'rgba(245, 158, 11, 0.2)', border: '1px solid rgba(251, 191, 36, 0.4)', borderRadius: '6px', padding: '0.45rem 0.6rem' }}>
              <div style={{ fontSize: '0.7rem', color: '#fde68a' }}>दमकल (Fire)</div>
              <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '0.88rem' }}>{settings?.emergency_fire || '१०१'}</div>
            </div>
            <div style={{ background: 'rgba(56, 189, 248, 0.2)', border: '1px solid rgba(56, 189, 248, 0.4)', borderRadius: '6px', padding: '0.45rem 0.6rem' }}>
              <div style={{ fontSize: '0.7rem', color: '#bae6fd' }}>विपद् उद्धार</div>
              <div style={{ fontWeight: 800, color: '#ffffff', fontSize: '0.88rem' }}>{settings?.emergency_disaster || '११४४'}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link
              to="/pwa"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: '#0284c7',
                color: '#ffffff',
                padding: '0.42rem 0.8rem',
                borderRadius: '6px',
                fontSize: '0.78rem',
                fontWeight: 700,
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
                  color: '#ffffff',
                  padding: '0.42rem 0.8rem',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                <ExternalLink size={13} /> वेबसाइट
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div style={{ backgroundColor: '#19478C', padding: '0.75rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.16)' }}>
        <div className="gov-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.76rem', color: '#DBEAFE' }}>
          <span>© सर्वाधिकार सुरक्षित {palikaName} • {officeTitle}</span>
          <span style={{ fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.2px' }}>
            Created By Narayan Chhetri
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <ShieldAlert size={13} color="#fbbf24" />
            स्थानीय सरकार एकीकृत प्रणाली v3.0 • Municipal Digital Twins
          </span>
        </div>
      </div>
    </footer>
  );
};
