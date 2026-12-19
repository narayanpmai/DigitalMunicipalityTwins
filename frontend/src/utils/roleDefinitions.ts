export interface RoleDef {
  value: string;
  label: string;
  color: string;
  bg: string;
  border: string;
  desc: string;
}

export const ROLE_DEFINITIONS: RoleDef[] = [
  { value: 'super_admin', label: 'सुपर एडमिन (Super Admin)', color: '#dc2626', bg: '#fef2f2', border: '#fecaca', desc: 'सम्पूर्ण प्लेटफर्म तथा सबै पालिकाहरूको पूर्ण नियन्त्रण' },
  { value: 'admin', label: 'पालिका प्रशासक (Palika Admin)', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', desc: 'सम्बन्धित पालिकाको सम्पूर्ण मोड्युल तथा प्रयोगकर्ता व्यवस्थापन' },
  { value: 'cao', label: 'प्रमुख प्रशासकीय अधिकृत (CAO)', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', desc: 'अन्तिम निर्णय, ई-हस्ताक्षर तथा सिफारिस प्रमाणीकरण' },
  { value: 'planning_officer', label: 'योजना अधिकृत (Planning Officer)', color: '#059669', bg: '#ecfdf5', border: '#a7f3d0', desc: 'योजना, बजेट तर्जुमा, अनुगमन तथा मूल्याङ्कन' },
  { value: 'revenue_officer', label: 'राजस्व अधिकृत (Revenue Officer)', color: '#d97706', bg: '#fffbeb', border: '#fde68a', desc: 'कर, दस्तुर, राजस्व संकलन तथा दाखिला' },
  { value: 'ward_user', label: 'वडा सचिव / कर्मचारी (Ward User)', color: '#0891b2', bg: '#ecfeff', border: '#a5f3fc', desc: 'वडा स्तरको सेवा प्रवाह, नागरिक सिफारिस दर्ता' },
  { value: 'it_admin', label: 'सूचना प्रविधि अधिकृत (IT Admin)', color: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe', desc: 'डाटा इन्टिग्रेशन, सेन्सर, क्यामेरा तथा सर्भर' },
  { value: 'disaster_officer', label: 'विपद् अधिकृत (Disaster Officer)', color: '#ea580c', bg: '#fff7ed', border: '#fed7aa', desc: 'आपतकालीन पूर्वसूचना, साइरन तथा SMS प्रसारण' },
  { value: 'tourism_officer', label: 'पर्यटन अधिकृत (Tourism Officer)', color: '#0d9488', bg: '#f0fdfa', border: '#5eead4', desc: 'पर्यटन प्रवर्द्धन, सम्पदा तथा होमस्टे व्यवस्थापन' },
  { value: 'data_entry', label: 'तथ्यांक प्रविष्टि (Data Entry)', color: '#475569', bg: '#f1f5f9', border: '#cbd5e1', desc: 'पारिवारिक लगत तथा अभिलेख प्रविष्टि' },
  { value: 'public_citizen', label: 'नागरिक (Citizen)', color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', desc: 'सार्वजनिक सेवाग्राही' },
  { value: 'public_business', label: 'व्यवसाय/फर्म (Business)', color: '#ca8a04', bg: '#fefce8', border: '#fef08a', desc: 'व्यावसायिक प्रयोगकर्ता' },
  { value: 'public_contractor', label: 'निर्माण व्यवसायी (Contractor)', color: '#9333ea', bg: '#faf5ff', border: '#e9d5ff', desc: 'ठेकेदार / निर्माण व्यवसायी' },
  { value: 'public_engineer', label: 'प्राविधिक/इन्जिनियर (Engineer)', color: '#0ea5e9', bg: '#f0f9ff', border: '#bae6fd', desc: 'इन्जिनियर / डिजाइनर' },
  { value: 'health_officer', label: 'स्वास्थ्य अधिकृत (Health Officer)', color: '#be123c', bg: '#ffe4e6', border: '#fecdd3', desc: 'स्वास्थ्य शाखा प्रमुख / पालिका स्वास्थ्य प्रशासन' },
  { value: 'medical_officer', label: 'मेडिकल अधिकृत / डाक्टर (Medical Officer / Doctor)', color: '#0284c7', bg: '#e0f2fe', border: '#bae6fd', desc: 'अस्पताल ओपिडी, १५-शय्या भर्ना तथा क्लिनिकल उपचार' },
  { value: 'lab_technician', label: 'प्रयोगशाला प्राविधिक (Lab Technician)', color: '#9333ea', bg: '#faf5ff', border: '#e9d5ff', desc: 'ल्याब जाँच अर्डर, नमुना संकलन तथा परीक्षण नतिजा' },
  { value: 'pharmacist', label: 'फार्मेसी अधिकृत (Pharmacist)', color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', desc: 'फार्मेसी बिलिङ (POS), औषधि मौज्दात (e-LMIS) र खरिद दाखिला' },
  { value: 'education_officer', label: 'शिक्षा अधिकृत (Education Officer)', color: '#1d4ed8', bg: '#dbeafe', border: '#bfdbfe', desc: 'शिक्षा शाखा प्रमुख / अधिकृत' },
  { value: 'agriculture_officer', label: 'कृषि अधिकृत (Agriculture Officer)', color: '#4d7c0f', bg: '#ecfccb', border: '#d9f99d', desc: 'कृषि शाखा प्रमुख / अधिकृत' },
  { value: 'accountant', label: 'लेखा अधिकृत (Accountant)', color: '#047857', bg: '#d1fae5', border: '#a7f3d0', desc: 'लेखा शाखा प्रमुख / अधिकृत' },
  { value: 'engineer', label: 'इन्जिनियर (Engineer)', color: '#0369a1', bg: '#e0f2fe', border: '#7dd3fc', desc: 'इन्जिनियर' },
  { value: 'ossd_coordinator', label: 'एकद्वार सेवाकेन्द्र संयोजक (OSSD Coordinator)', color: '#0f4c81', bg: '#eff6ff', border: '#93c5fd', desc: 'एकद्वार सेवाकेन्द्रको दैनिक प्रक्रिया सहजीकरण र सेवा प्रवाह निगरानी (अनुसूची-२)' },
  { value: 'ossd_assistant', label: 'एकद्वार सेवाकेन्द्र सहायक (OSSD Assistant)', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', desc: 'सेवाग्राही सहायता, फाराम भर्न सहयोग, टोकन, दर्ता-चलानी र सेवा हस्तान्तरण' },
  { value: 'grievance_officer', label: 'गुनासो अधिकृत (Grievance Officer)', color: '#b45309', bg: '#fef3c7', border: '#fcd34d', desc: 'सेवाग्राही पृष्ठपोषण तथा गुनासो संकलन, सुनुवाइ र त्रैमासिक प्रतिवेदन (दफा ६(५))' },
];
