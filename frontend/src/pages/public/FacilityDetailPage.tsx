import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './FacilityDetailPage.css';
import { projectsApi } from '../../api/projects';
import { municipalityApi } from '../../api/municipality';
import { tourismApi } from '../../api/tourism';
import { representativesApi } from '../../api/representatives';
import { useTenant } from '../../context/TenantContext';
import { isPanchpokhariTenant } from '../../api/client';
import { formatNepaliBudget, getBaselineProfile, toNp } from './facilityDetailHelpers';
import { FacilityDetailTabPanels } from './FacilityDetailTabPanels';

interface FacilityDetailPageProps {
  forcedType?: 'school' | 'health_post' | 'ward_office' | 'viewpoint';
}

// Synchronous helper providing baseline profiles with 0ms delay
export const FacilityDetailPage: React.FC<FacilityDetailPageProps> = ({ forcedType }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { settings, tenantId } = useTenant();
  const isPanchpokhari = isPanchpokhariTenant(tenantId);
  const tenantInfo = {
    isPanchpokhari,
    palikaName: settings?.palika_name || (isPanchpokhari ? 'पाँचपोखरी थाङपाल गाउँपालिका, सिन्धुपाल्चोक' : 'स्थानीय तह'),
    email: settings?.email,
    phone: settings?.phone,
  };

  // Extract ID reliably from URL params or location pathname
  const pathParts = location.pathname.split('/').filter(Boolean);
  const rawId = id || (pathParts.length > 1 ? pathParts[pathParts.length - 1] : '37');

  // Synchronous initialization ensures immediate render without loading delay
  const [data, setData] = useState<any>(() => getBaselineProfile(rawId, forcedType, tenantInfo));
  const [allWards, setAllWards] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedMapLayer, setSelectedMapLayer] = useState<'streets' | 'satellite' | 'terrain'>('satellite');
  const [charterSearch, setCharterSearch] = useState<string>('');
  const [charterCategory, setCharterCategory] = useState<string>('all');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const mapOverlayGroupRef = useRef<L.LayerGroup | null>(null);


  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Re-fetch or refresh from API in background
  useEffect(() => {
    const facilityId = rawId || '37';
    let baseData = getBaselineProfile(facilityId, forcedType, tenantInfo);
    setData(baseData);
    setCharterSearch('');
    setCharterCategory('all');

    const fetchData = async () => {
      try {
        const facilityType = baseData.type;
        
        if (facilityType === 'ward_office') {
          const wardNum = baseData.wardNo;

          // Fetch all wards for the top quick-switcher bar
          try {
            const wards = await municipalityApi.getWards();
            if (Array.isArray(wards) && wards.length > 0) {
              setAllWards(wards);
            }
          } catch (e) {
            console.error('Failed to fetch wards list', e);
          }

          // Fetch unified 360° Ward Profile (Ward + Branch + Representatives + HRMS Employees + Badapatra + Projects + Demographics + Notices + Facilities + GeoJSON)
          let unifiedLoaded = false;
          try {
            const fullProfile: any = await municipalityApi.getWardFullProfile(wardNum);
            if (fullProfile && fullProfile.ward) {
              unifiedLoaded = true;
              const wardDetails = fullProfile.ward;
              const branchInfo = fullProfile.branch || null;
              const projSummary = fullProfile.projectSummary || null;
              const liveProjects = Array.isArray(fullProfile.projects) ? fullProfile.projects : [];
              const liveReps = Array.isArray(fullProfile.representatives) ? fullProfile.representatives : [];
              const liveEmployees = Array.isArray(fullProfile.employees) ? fullProfile.employees : [];
              const liveCharter = Array.isArray(fullProfile.citizenCharter) ? fullProfile.citizenCharter : [];
              const liveDemo = fullProfile.demographics || null;
              const liveNotices = Array.isArray(fullProfile.notices) ? fullProfile.notices : [];
              const liveSchools = Array.isArray(fullProfile.schools) ? fullProfile.schools : [];
              const liveHealth = Array.isArray(fullProfile.healthFacilities) ? fullProfile.healthFacilities : [];
              const liveTourism = Array.isArray(fullProfile.tourismSites) ? fullProfile.tourismSites : [];

              const chairName = wardDetails.wardChairName || wardDetails.chairperson || baseData.aboutWard?.chairpersonName || '';
              const secName = wardDetails.secretary || baseData.aboutWard?.secretaryName || '';
              const wardPop = Number(wardDetails.totalPopulation || wardDetails.population || 0);
              const wardHh = Number(wardDetails.households || 0);
              const wardFemale = Number(wardDetails.femalePopulation || 0);
              const wardMale = Number(wardDetails.malePopulation || 0);

              const mergedReps = liveReps.length > 0
                ? liveReps
                : [
                    ...(chairName ? [{ name: chairName, designation: 'वडा अध्यक्ष', contact: wardDetails.phone || '' }] : []),
                  ];

              baseData = {
                ...baseData,
                name: wardDetails.name || branchInfo?.name || baseData.name,
                code: branchInfo?.code || baseData.code,
                contact: wardDetails.phone || branchInfo?.contactPhone || baseData.contact,
                email: wardDetails.email || branchInfo?.email || baseData.email,
                lat: wardDetails.centerLat ?? baseData.lat,
                lng: wardDetails.centerLng ?? baseData.lng,
                panoramaUrl: wardDetails.panoramaUrl || baseData.panoramaUrl,
                branchInfo,
                aboutWard: {
                  ...baseData.aboutWard,
                  overview: wardDetails.description || branchInfo?.description || baseData.aboutWard?.overview,
                  areaSqKm: wardDetails.areaSqKm ?? baseData.aboutWard?.areaSqKm,
                  boundaries: wardDetails.boundaries || baseData.aboutWard?.boundaries || null,
                  femalePopulation: wardFemale || baseData.aboutWard?.femalePopulation,
                  malePopulation: wardMale || baseData.aboutWard?.malePopulation,
                  schoolsCount: liveSchools.length || wardDetails.schools || baseData.aboutWard?.schoolsCount || 0,
                  healthPostsCount: liveHealth.length || wardDetails.healthPosts || baseData.aboutWard?.healthPostsCount || 0,
                  chairpersonName: chairName,
                  secretaryName: secName,
                  address: wardDetails.officeLocation || baseData.aboutWard?.address,
                  mainSettlements: wardDetails.mainSettlement
                    ? String(wardDetails.mainSettlement).split(',').map((s: string) => s.trim()).filter(Boolean)
                    : baseData.aboutWard?.mainSettlements || [],
                },
                kpis: {
                  ...baseData.kpis,
                  totalPopulation: wardPop || baseData.kpis?.totalPopulation,
                  totalHouseholds: wardHh || baseData.kpis?.totalHouseholds,
                  annualBudget: projSummary && projSummary.totalBudget > 0
                    ? formatNepaliBudget(projSummary.totalBudget)
                    : (projSummary ? 'रु. ०' : baseData.kpis?.annualBudget),
                  activeProjectsCount: projSummary ? projSummary.totalCount : baseData.kpis?.activeProjectsCount,
                  completedProjectsCount: projSummary ? projSummary.completedCount : 0,
                  completedProjectsPercentage: projSummary ? projSummary.avgProgress : baseData.kpis?.completedProjectsPercentage,
                },
                representatives: mergedReps,
                employees: liveEmployees,
                citizenCharter: liveCharter.length > 0 ? liveCharter : baseData.citizenCharter,
                citizenCharterIsLive: liveCharter.length > 0,
                developmentProjects: liveProjects.map((p: any) => ({
                  id: p.id,
                  projectCode: p.projectCode,
                  name: p.name,
                  sector: p.sector,
                  fiscalYear: p.fiscalYear,
                  status: p.status,
                  budgetRaw: p.budget,
                  budget: p.budget ? `रु. ${Number(p.budget).toLocaleString('en-IN')}` : '—',
                  progressPercentage: p.progressPercentage || 0,
                  financialProgress: p.financialProgress || 0,
                  progress: `${p.progressPercentage || 0}% सम्पन्न`,
                  location: p.location,
                  marfat: p.marfat,
                })),
                projectSummary: projSummary,
                demographics: {
                  literacyRate: liveDemo?.literacyRate || baseData.demographics?.literacyRate || 0,
                  ethnicDistribution: (liveDemo?.ethnicDistribution?.length > 0)
                    ? liveDemo.ethnicDistribution
                    : baseData.demographics?.ethnicDistribution || [],
                  ageDistribution: liveDemo?.ageDistribution || [],
                  motherTongues: liveDemo?.motherTongues || [],
                },
                notices: liveNotices,
                wardSchools: liveSchools,
                wardHealthFacilities: liveHealth,
                wardTourismSites: liveTourism,
                wardGeoJson: fullProfile.wardGeoJson || null,
              };
            }
          } catch (e) {
            console.error('Failed to fetch unified ward profile, falling back to individual endpoints', e);
          }

          // Fallback if unified endpoint failed
          if (!unifiedLoaded) {
            try {
              const projRes: any = await projectsApi.getAll({ ward: wardNum });
              const projList: any[] = Array.isArray(projRes) ? projRes : (projRes?.data || []);
              if (projList.length > 0) {
                baseData = {
                  ...baseData,
                  developmentProjects: projList.map((p: any) => ({
                    name: p.name,
                    budget: `रु. ${p.budget?.toLocaleString() || 0}`,
                    progress: `${p.progressPercentage || 0}% सम्पन्न`
                  }))
                };
              }
            } catch (e) {
              console.error('Failed to fetch projects', e);
            }

            try {
              const reps = await representativesApi.getAll();
              const wardReps = (Array.isArray(reps) ? reps : []).filter(
                (r: any) => Number(r.wardNo ?? r.ward_no) === wardNum
              );
              if (wardReps.length > 0) {
                baseData = {
                  ...baseData,
                  representatives: wardReps.map((r: any) => ({
                    name: r.name,
                    designation: r.designation || r.position || 'वडा प्रतिनिधि',
                    contact: r.phone || r.contact || '',
                  })),
                };
              }
            } catch (e) {
              console.error('Failed to fetch ward representatives', e);
            }

            try {
              const dests = await tourismApi.getDestinations();
              const wardDests = (Array.isArray(dests) ? dests : []).filter(
                (d: any) => Number(d.wardNo) === wardNum
              );
              baseData = { ...baseData, wardTourismSites: wardDests };
            } catch (e) {
              console.error('Failed to fetch ward destinations', e);
            }
          }

          setData({ ...baseData });
          return;
        }

        const res = await fetch(`/api/v1/gis/facilities/${facilityId}`);
        if (res.ok) {
          const json = await res.json();
          if (json && json.name) {
            setData((prev: any) => ({ ...prev, ...json }));
          }
        }
      } catch (e) {
        console.error(e);
      }
    };

    fetchData();
  }, [rawId, forcedType, tenantId, settings?.palika_name]);

  // Leaflet map setup
  useEffect(() => {
    if (!data || !mapContainerRef.current) return;

    const lat = Number(data.lat) || 27.9405;
    const lng = Number(data.lng) || 85.5935;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: 14,
        maxZoom: 22,
        zoomControl: true,
      });

      mapInstanceRef.current = map;

      // Base tile
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '&copy; Esri & NASA',
        maxNativeZoom: 19,
        maxZoom: 22,
      }).addTo(map);

      mapOverlayGroupRef.current = L.layerGroup().addTo(map);
    }

    const map = mapInstanceRef.current;
    const overlayGroup = mapOverlayGroupRef.current || L.layerGroup().addTo(map);
    mapOverlayGroupRef.current = overlayGroup;
    overlayGroup.clearLayers();

    const pinColor = data.type === 'health_post' ? '#e11d48' : data.type === 'ward_office' ? '#059669' : data.type === 'viewpoint' ? '#d97706' : '#1d4ed8';
    const pinEmoji = data.type === 'health_post' ? '🏥' : data.type === 'ward_office' ? '🏛️' : data.type === 'viewpoint' ? '🏔️' : '🏫';

    // Render real Ward Boundary Polygon if available
    let fittedBounds = false;
    if (data.type === 'ward_office' && data.wardGeoJson && data.wardGeoJson.geometry) {
      try {
        const polyLayer = L.geoJSON(data.wardGeoJson, {
          style: {
            color: '#dc143c',
            weight: 3,
            fillColor: '#003893',
            fillOpacity: 0.16,
            dashArray: '6, 4',
          },
        }).addTo(overlayGroup);
        polyLayer.bindPopup(`<b>${data.name}</b><br>वडा सिमाना क्षेत्र`);
        const bounds = polyLayer.getBounds();
        if (bounds && bounds.isValid()) {
          map.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
          fittedBounds = true;
        }
      } catch (e) {
        console.warn('Failed to render ward GeoJSON polygon', e);
      }
    }

    const customIcon = L.divIcon({
      className: 'facility-detail-pin',
      html: `
        <div style="
          background: ${pinColor};
          color: white;
          padding: 6px 12px;
          border-radius: 9999px;
          font-size: 13px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 6px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.35);
          border: 2px solid white;
          white-space: nowrap;
        ">
          <span>${pinEmoji}</span>
          <span>${data.name}</span>
        </div>
      `,
      iconSize: [120, 36],
      iconAnchor: [60, 18],
    });

    const marker = L.marker([lat, lng], { icon: customIcon }).addTo(overlayGroup);
    marker.bindPopup(`<b>${data.name}</b><br>GPS: ${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E`);

    if (!fittedBounds) {
      L.circle([lat, lng], {
        radius: 500,
        color: pinColor,
        fillColor: pinColor,
        fillOpacity: 0.15,
        weight: 2,
        dashArray: '5, 5',
      }).addTo(overlayGroup).bindPopup('Shapely Geodesic Buffer (५०० मिटर प्रभाव क्षेत्र)');
      map.setView([lat, lng], 15);
    }

    // Add ward schools, health facilities, and tourism markers on Ward Profile map
    if (data.type === 'ward_office') {
      const addFacilityPin = (fLat: number, fLng: number, emoji: string, bg: string, title: string, subtitle: string) => {
        if (!fLat || !fLng) return;
        const icon = L.divIcon({
          className: 'ward-sub-pin',
          html: `<div style="background:${bg};color:#fff;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${emoji}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker([fLat, fLng], { icon })
          .addTo(overlayGroup)
          .bindPopup(`<b>${emoji} ${title}</b><br><span style="font-size:12px;color:#475569">${subtitle}</span>`);
      };

      (data.wardSchools || []).forEach((s: any) =>
        addFacilityPin(Number(s.lat), Number(s.lng), '🏫', '#1d4ed8', s.name, `विद्यालय • विद्यार्थी: ${s.totalStudents || 0}`)
      );
      (data.wardHealthFacilities || []).forEach((h: any) =>
        addFacilityPin(Number(h.lat), Number(h.lng), '🏥', '#e11d48', h.name, h.category || 'स्वास्थ्य संस्था')
      );
      (data.wardTourismSites || []).forEach((t: any) =>
        addFacilityPin(Number(t.lat), Number(t.lng), '🏔️', '#d97706', t.name, t.category || 'पर्यटकीय स्थल')
      );
    }

    setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 250);
  }, [data, activeTab]);

  const changeTileLayer = (layer: 'streets' | 'satellite' | 'terrain') => {
    setSelectedMapLayer(layer);
    if (!mapInstanceRef.current) return;

    mapInstanceRef.current.eachLayer((l) => {
      if (l instanceof L.TileLayer) {
        mapInstanceRef.current?.removeLayer(l);
      }
    });

    let newUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    let maxNative = 19;

    if (layer === 'streets') {
      newUrl = 'https://{s}.tile.openstreetmap.org/{z}/{y}/{x}.png';
      maxNative = 19;
    } else if (layer === 'terrain') {
      newUrl = 'https://{s}.tile.opentopomap.org/{z}/{y}/{x}.png';
      maxNative = 17;
    }

    L.tileLayer(newUrl, {
      maxNativeZoom: maxNative,
      maxZoom: 22,
    }).addTo(mapInstanceRef.current);
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast('लिङ्क सफलतापुर्वक प्रतिलिपि (Copy) गरियो!');
  };

  const printProfile = () => {
    window.print();
  };

  const facilityType = data.type || forcedType || 'school';
  const typeTheme = facilityType === 'health_post' ? 'health' : facilityType === 'ward_office' ? 'ward' : facilityType === 'viewpoint' ? 'tourism' : 'school';


  return (
    <div className="facility-detail-container">
        {/* Top Navbar */}
      <nav className="facility-nav-bar">
        <a href={
          typeTheme === 'health' ? '/health' :
          typeTheme === 'school' ? '/education' :
          typeTheme === 'tourism' ? '/tourism' :
          '/'
        } className="facility-back-btn">
          <span>←</span>
          <span>
            {typeTheme === 'health' ? 'स्वास्थ्य सेवा पोर्टलमा फर्कनुहोस्' :
             typeTheme === 'school' ? 'MunSMS मा फर्कनुहोस्' :
             typeTheme === 'tourism' ? 'पर्यटन पोर्टलमा फर्कनुहोस्' :
             'गृहपृष्ठमा फर्कनुहोस्'}
          </span>
        </a>

        {facilityType === 'ward_office' && allWards.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {allWards.map((w: any) => {
              const wno = Number(w.wardNo ?? w.wardNumber);
              const isCurrent = wno === Number(data.wardNo);
              return (
                <button
                  key={wno}
                  type="button"
                  onClick={() => {
                    setActiveTab(0);
                    navigate(`/facilities/ward_office/w_${wno}`);
                  }}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '999px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: isCurrent ? '1px solid #003893' : '1px solid #cbd5e1',
                    background: isCurrent ? '#003893' : '#ffffff',
                    color: isCurrent ? '#ffffff' : '#1e293b',
                    borderBottom: isCurrent ? '2px solid #dc143c' : undefined,
                  }}
                >
                  वडा {String(wno).replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)])}
                </button>
              );
            })}
          </div>
        )}

        <div className="facility-actions-top">
          <button onClick={copyShareLink} className="btn-action-pill">
            <span>🔗</span>
            <span>सेयर</span>
          </button>
          <button onClick={printProfile} className="btn-action-pill primary">
            <span>🖨️</span>
            <span>विवरण प्रिन्ट</span>
          </button>
        </div>
      </nav>

      {/* Hero Header Banner */}
      <header className={`facility-hero-banner ${typeTheme}`}>
        <div className="facility-hero-inner">
          <div className="facility-badge-row">
            <span className={`badge-tag type-${typeTheme}`}>
              {facilityType === 'health_post' ? '🏥 स्वास्थ्य संस्था' :
               facilityType === 'ward_office' ? '🏛️ वडा कार्यालय' :
               facilityType === 'viewpoint' ? '🏔️ पर्यटकीय सम्पदा' : '🏫 शिक्षा प्रणाली'}
            </span>
            <span className="badge-tag light">वडा नं. {toNp(data.wardNo)}</span>
            <span className="badge-tag light">कोड: {data.code || data.id}</span>
            {data.establishedDate && <span className="badge-tag light">स्थापना: {toNp(data.establishedDate)}</span>}
          </div>

          <div className="facility-title-block">
            <div className="facility-logo-emblem">
              {facilityType === 'health_post' ? '🏥' :
               facilityType === 'ward_office' ? '🏛️' :
               facilityType === 'viewpoint' ? '🏔️' : '🏫'}
            </div>
            <div>
              <h1 className="facility-main-heading">{data.name}</h1>
              {data.slogan && <p className="facility-slogan">"{data.slogan}"</p>}
              <div className="facility-location-line">
                <span>📍</span>
                <span>{data.municipality || tenantInfo.palikaName} • GPS: {data.lat?.toFixed(4)}° N, {data.lng?.toFixed(4)}° E</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* KPI Highlight Cards Grid */}
      <section className="facility-kpi-grid">
        {facilityType === 'school' && (
          <>
            <div className="facility-kpi-card">
              <div className="facility-kpi-icon">👥</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">कुल विद्यार्थी</span>
                <span className="facility-kpi-value">{data.kpis?.totalStudents || 385} जना</span>
                <span className="facility-kpi-sub">छात्रा: {data.kpis?.femaleStudents || 201} | छात्र: {data.kpis?.maleStudents || 184}</span>
              </div>
            </div>
            <div className="facility-kpi-card green">
              <div className="facility-kpi-icon">👨‍🏫</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">शिक्षक तथा कर्मचारी</span>
                <span className="facility-kpi-value">{data.kpis?.totalTeachers || 18} जना</span>
                <span className="facility-kpi-sub">स्वीकृत दरबन्दी तथा राहत</span>
              </div>
            </div>
            <div className="facility-kpi-card rose">
              <div className="facility-kpi-icon">🏛️</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">भौतिक संरचना</span>
                <span className="facility-kpi-value">{data.kpis?.totalBuildings || 3} भवन / {data.kpis?.totalClassrooms || 16} कोठा</span>
                <span className="facility-kpi-sub">पक्की कक्षाकोठा</span>
              </div>
            </div>
            <div className="facility-kpi-card amber">
              <div className="facility-kpi-icon">⭐</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">समग्र मूल्याङ्कन (SMEPMS)</span>
                <span className="facility-kpi-value">{data.kpis?.overallScore || 84.5}%</span>
                <span className="facility-kpi-sub" style={{ color: '#2563eb', fontWeight: 700 }}>उत्कृष्ट (६५-९०%)</span>
              </div>
            </div>
          </>
        )}

        {facilityType === 'health_post' && (
          <>
            <div className="facility-kpi-card rose">
              <div className="facility-kpi-icon">🛏️</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">कुल शय्या (Beds)</span>
                <span className="facility-kpi-value">{data.kpis?.totalBeds || 15} शय्या</span>
                <span className="facility-kpi-sub">इन्डोर तथा प्रसूति वार्ड</span>
              </div>
            </div>
            <div className="facility-kpi-card">
              <div className="facility-kpi-icon">🩺</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">दैनिक औसत ओपीडी</span>
                <span className="facility-kpi-value">{data.kpis?.dailyOpdAvg || 65}+ जना</span>
                <span className="facility-kpi-sub">सामान्य चिकित्सा तथा परामर्श</span>
              </div>
            </div>
            <div className="facility-kpi-card green">
              <div className="facility-kpi-icon">👩‍⚕️</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">स्वास्थ्यकर्मी तथा जनशक्ति</span>
                <span className="facility-kpi-value">{data.kpis?.totalStaff || 14} जना</span>
                <span className="facility-kpi-sub">डाक्टर, एच.ए., अनमी, अहेव</span>
              </div>
            </div>
            <div className="facility-kpi-card amber">
              <div className="facility-kpi-icon">🚑</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">एम्बुलेन्स सेवा</span>
                <span className="facility-kpi-value" style={{ color: '#16a34a' }}>२४/७ सक्रिय</span>
                <span className="facility-kpi-sub">{data.kpis?.ambulanceContact || '९८५११००११२'}</span>
              </div>
            </div>
          </>
        )}

        {facilityType === 'ward_office' && (
          <>
            <div className="facility-kpi-card green">
              <div className="facility-kpi-icon">👥</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">वडाको कुल जनसंख्या</span>
                <span className="facility-kpi-value">{data.kpis?.totalPopulation ? `${toNp(Number(data.kpis.totalPopulation).toLocaleString('en-IN'))} जना` : '—'}</span>
                <span className="facility-kpi-sub">जनगणना २०७८ तथ्याङ्क</span>
              </div>
            </div>
            <div className="facility-kpi-card">
              <div className="facility-kpi-icon">🏡</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">कुल घरधुरी संख्या</span>
                <span className="facility-kpi-value">{data.kpis?.totalHouseholds ? `${toNp(Number(data.kpis.totalHouseholds).toLocaleString('en-IN'))} घरधुरी` : '—'}</span>
                <span className="facility-kpi-sub">
                  औसत परिवार संख्या {data.kpis?.totalPopulation && data.kpis?.totalHouseholds ? toNp((Number(data.kpis.totalPopulation) / Number(data.kpis.totalHouseholds)).toFixed(2)) : '—'}
                </span>
              </div>
            </div>
            <div className="facility-kpi-card amber">
              <div className="facility-kpi-icon">💰</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">वार्षिक विकास बजेट</span>
                <span className="facility-kpi-value">{toNp(data.kpis?.annualBudget || '—')}</span>
                <span className="facility-kpi-sub">वडास्तरीय पूर्वाधार तथा विकास</span>
              </div>
            </div>
            <div className="facility-kpi-card rose">
              <div className="facility-kpi-icon">📋</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">चालु योजना तथा आयोजना</span>
                <span className="facility-kpi-value">{toNp(data.kpis?.activeProjectsCount ?? 0)} वटा</span>
                <span className="facility-kpi-sub">औसत प्रगति: {toNp(data.kpis?.completedProjectsPercentage ?? 0)}%</span>
              </div>
            </div>
          </>
        )}

        {facilityType === 'viewpoint' && (
          <>
            <div className="facility-kpi-card amber">
              <div className="facility-kpi-icon">🏔️</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">उचाइ (Altitude)</span>
                <span className="facility-kpi-value">{data.kpis?.altitudeMeters || 4100} मिटर</span>
                <span className="facility-kpi-sub">समुद्री सतहबाट</span>
              </div>
            </div>
            <div className="facility-kpi-card green">
              <div className="facility-kpi-icon">🍂</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">उपयुक्त मौसम</span>
                <span className="facility-kpi-value">{data.kpis?.bestSeason || 'असोज - कार्तिक'}</span>
                <span className="facility-kpi-sub">तथा जनैपूर्णिमा महामेला</span>
              </div>
            </div>
            <div className="facility-kpi-card">
              <div className="facility-kpi-icon">🥾</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">पदयात्रा अवधि</span>
                <span className="facility-kpi-value">{data.kpis?.trekDurationDays || 4} दिन</span>
                <span className="facility-kpi-sub">{isPanchpokhari ? 'काठमाडौं - पाँचपोखरी राउन्ड' : 'स्थानीय पदमार्ग राउन्ड'}</span>
              </div>
            </div>
            <div className="facility-kpi-card rose">
              <div className="facility-kpi-icon">🚩</div>
              <div className="facility-kpi-info">
                <span className="facility-kpi-label">वार्षिक पर्यटक</span>
                <span className="facility-kpi-value">{data.kpis?.annualTourists || '१५,०००+'}</span>
                <span className="facility-kpi-sub">आन्तरिक तथा बाह्य भक्तजन</span>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Main Content Area with Sector-Specific Tabs */}
      <main className="facility-content-wrapper">
        {/* TAB BUTTONS */}
        <div className="gov-tab-dock gov-tab-dock--3">
          {facilityType === 'school' && (
            <>
              <button type="button" className={`gov-tab-btn ${activeTab === 0 ? 'active' : ''}`} onClick={() => setActiveTab(0)}>
                <span>🏫 विद्यालय परिचय</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 1 ? 'active' : ''}`} onClick={() => setActiveTab(1)}>
                <span>🏗️ भौतिक पूर्वाधार तथा सुविधा</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 2 ? 'active' : ''}`} onClick={() => setActiveTab(2)}>
                <span>📊 शैक्षिक तथ्याङ्क तथा भर्ना</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 3 ? 'active' : ''}`} onClick={() => setActiveTab(3)}>
                <span>👨‍🏫 शिक्षक तथा कर्मचारी विवरण</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 4 ? 'active' : ''}`} onClick={() => setActiveTab(4)}>
                <span>📈 समग्र मूल्याङ्कन स्थिति (SMEPMS)</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 5 ? 'active' : ''}`} onClick={() => setActiveTab(5)}>
                <span>🗺️ स्थान तथा इन्टिग्रेटेड नक्सा</span>
              </button>
            </>
          )}

          {facilityType === 'health_post' && (
            <>
              <button type="button" className={`gov-tab-btn ${activeTab === 0 ? 'active' : ''}`} onClick={() => setActiveTab(0)}>
                <span>🏥 संस्था परिचय</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 1 ? 'active' : ''}`} onClick={() => setActiveTab(1)}>
                <span>🩺 उपलब्ध स्वास्थ्य सेवाहरू</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 2 ? 'active' : ''}`} onClick={() => setActiveTab(2)}>
                <span>🏢 शय्या तथा भौतिक पूर्वाधार</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 3 ? 'active' : ''}`} onClick={() => setActiveTab(3)}>
                <span>👩‍⚕️ स्वास्थ्यकर्मी तथा जनशक्ति</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 4 ? 'active' : ''}`} onClick={() => setActiveTab(4)}>
                <span>💊 औषधि मौज्दात तथा स्वास्थ्य सूचक</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 5 ? 'active' : ''}`} onClick={() => setActiveTab(5)}>
                <span>🗺️ आपत्कालीन एम्बुलेन्स तथा नक्सा</span>
              </button>
            </>
          )}

          {facilityType === 'ward_office' && (
            <>
              <button type="button" className={`gov-tab-btn ${activeTab === 0 ? 'active' : ''}`} onClick={() => setActiveTab(0)}>
                <span>🏛️ वडा परिचय तथा भूगोल</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 1 ? 'active' : ''}`} onClick={() => setActiveTab(1)}>
                <span>👥 जनप्रतिनिधि तथा कर्मचारी</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 2 ? 'active' : ''}`} onClick={() => setActiveTab(2)}>
                <span>📜 नागरिक सेवा तथा बडापत्र</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 3 ? 'active' : ''}`} onClick={() => setActiveTab(3)}>
                <span>🏗️ विकास बजेट तथा योजनाहरू</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 4 ? 'active' : ''}`} onClick={() => setActiveTab(4)}>
                <span>📊 जनसाङ्ख्यिक तथा बस्ती विवरण</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 5 ? 'active' : ''}`} onClick={() => setActiveTab(5)}>
                <span>🗺️ वडा सिमाना तथा नक्सा</span>
              </button>
            </>
          )}

          {facilityType === 'viewpoint' && (
            <>
              <button type="button" className={`gov-tab-btn ${activeTab === 0 ? 'active' : ''}`} onClick={() => setActiveTab(0)}>
                <span>🏔️ गन्तव्य परिचय र महत्त्व</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 1 ? 'active' : ''}`} onClick={() => setActiveTab(1)}>
                <span>🌟 मुख्य आकर्षणहरू</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 2 ? 'active' : ''}`} onClick={() => setActiveTab(2)}>
                <span>🥾 पदमार्ग तथा यात्रा तालिका</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 3 ? 'active' : ''}`} onClick={() => setActiveTab(3)}>
                <span>🏡 होटल तथा होमस्टे सुविधा</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 4 ? 'active' : ''}`} onClick={() => setActiveTab(4)}>
                <span>⚠️ मौसम तथा लेक लाग्ने सुरक्षा</span>
              </button>
              <button type="button" className={`gov-tab-btn ${activeTab === 5 ? 'active' : ''}`} onClick={() => setActiveTab(5)}>
                <span>🗺️ ३D भू-धरातल तथा नक्सा</span>
              </button>
            </>
          )}
        </div>

        <FacilityDetailTabPanels
          activeTab={activeTab}
          facilityType={facilityType}
          data={data}
          charterSearch={charterSearch}
          setCharterSearch={setCharterSearch}
          charterCategory={charterCategory}
          setCharterCategory={setCharterCategory}
          selectedMapLayer={selectedMapLayer}
          changeTileLayer={changeTileLayer}
          mapContainerRef={mapContainerRef}
        />
      </main>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="facility-toast">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
