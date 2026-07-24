import React, { useState } from 'react';
import { 
  X, 
  Camera as CameraIcon, 
  Check, 
  User, 
  Phone, 
  ShieldAlert,
  Pill,
  Activity
} from 'lucide-react';
import { CareProfile, MedicationReminder } from '../types';
import { CareCircleLogo } from '../lib/constants';

interface PatientProfileProps {
  onClose: () => void;
  profiles: CareProfile[];
  activePatientId: string;
  onSetActivePatientId: (id: string) => void;
  onAddPatientProfile: (profile: CareProfile) => void;
  onUpdateProfile: (profile: CareProfile) => void;
  onAddReminder?: (reminder: Omit<MedicationReminder, 'id' | 'familyId' | 'status'>) => void;
  lang: 'en' | 'de';
}

export default function PatientProfile({
  onClose,
  profiles,
  activePatientId,
  onSetActivePatientId,
  onAddPatientProfile,
  onUpdateProfile,
  lang
}: PatientProfileProps) {
  const careProfile = profiles.find(p => p.patientId === activePatientId) || profiles[0] || {
    familyId: 'johnes_family',
    patientId: 'patient_1',
    patientName: 'Clara Johnes',
    patientAge: 78,
    patientAvatarUrl: '/default-avatar.svg',
    chronicConditions: ['Hypertension', 'Mild Osteoarthritis'],
    allergies: ['Penicillin'],
    medications: [
      { name: 'Amlodipine', dose: '5mg', frequency: 'Morning' },
      { name: 'Ramipril', dose: '2.5mg', frequency: 'Morning' }
    ]
  };

  // Form Fields State (All collected during signup)
  const [photoUrl, setPhotoUrl] = useState<string>(
    careProfile.patientPhotoUrl || careProfile.patientAvatarUrl || '/default-avatar.svg'
  );
  const [fullName, setFullName] = useState<string>(careProfile.patientName || '');
  const [dob, setDob] = useState<string>(careProfile.dateOfBirth || careProfile.patientDob || '1948-03-14');
  const [gender, setGender] = useState<string>((careProfile as any).gender || 'female');
  const [bloodType, setBloodType] = useState<string>(careProfile.bloodType || 'A+');
  const [weight, setWeight] = useState<string>((careProfile as any).weight || '68');
  
  const [allergiesText, setAllergiesText] = useState<string>(
    Array.isArray(careProfile.allergies) ? careProfile.allergies.join(', ') : 'Penicillin'
  );
  const [chronicConditionsText, setChronicConditionsText] = useState<string>(
    Array.isArray(careProfile.chronicConditions) ? careProfile.chronicConditions.join('\n') : 'Hypertension\nMild Osteoarthritis'
  );
  const [medicationsText, setMedicationsText] = useState<string>(
    careProfile.medications ? careProfile.medications.map(m => `${m.name} ${m.dose || ''} (${m.frequency || ''})`.trim()).join('\n') : 'Amlodipine 5mg (Morning)\nRamipril 2.5mg (Morning)'
  );

  // Emergency Contact State
  const initialEmergency = careProfile.emergencyContacts?.[0] || {
    name: 'Joanna Johnes',
    relationship: 'Daughter / Primary Caregiver',
    phone: '+49 170 1234567'
  };
  const [emergencyName, setEmergencyName] = useState<string>(initialEmergency.name);
  const [emergencyRelationship, setEmergencyRelationship] = useState<string>(initialEmergency.relationship);
  const [emergencyPhone, setEmergencyPhone] = useState<string>(initialEmergency.phone);

  const [toastMsg, setToastMsg] = useState('');

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2500);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setPhotoUrl(dataUrl);
        triggerToast('Patient photo updated!');

        // Call API endpoint POST /api/patient/photo
        const formData = new FormData();
        formData.append('photo', file);
        fetch('/api/patient/photo', { method: 'POST', body: formData }).catch(err => console.error(err));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAllergies = allergiesText
      .split(/,|\n/)
      .map(s => s.trim())
      .filter(Boolean);

    const parsedConditions = chronicConditionsText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const parsedMeds = medicationsText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean)
      .map(line => ({ name: line, dose: '', frequency: '' }));

    const updatedProfile: CareProfile = {
      ...careProfile,
      patientName: fullName,
      patientAvatarUrl: photoUrl,
      patientPhotoUrl: photoUrl,
      dateOfBirth: dob,
      patientDob: dob,
      bloodType: bloodType,
      allergies: parsedAllergies,
      chronicConditions: parsedConditions,
      medications: parsedMeds,
      emergencyContacts: [{ name: emergencyName, relationship: emergencyRelationship, phone: emergencyPhone }],
      ...( { gender, weight } as any )
    };

    // Call API endpoint PUT /api/patient
    try {
      await fetch('/api/patient', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName,
          dob,
          gender,
          bloodType,
          weight,
          allergies: parsedAllergies,
          conditions: parsedConditions,
          medications: medicationsText,
          photoUrl
        })
      });
    } catch (err) {
      console.warn('PUT /api/patient sync failed:', err);
    }

    onUpdateProfile(updatedProfile);
    triggerToast(lang === 'en' ? 'Patient Profile Saved!' : 'Patientenprofil gespeichert!');
  };

  return (
    <div className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex justify-end animate-fade-in text-left">
      <div className="bg-[#F8FAF9] w-full max-w-lg h-full flex flex-col shadow-2xl relative overflow-hidden font-sans">
        
        {/* Header */}
        <header className="px-6 py-4 border-b border-outline-variant/15 flex justify-between items-center bg-white">
          <div className="flex items-center gap-2">
            <CareCircleLogo className="w-7 h-7 text-[#2F4F4F]" />
            <div>
              <h3 className="font-sans text-base font-bold text-[#2F4F4F]">Patient Profile</h3>
              <p className="font-sans text-[11px] text-[#52796F]">{fullName}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-container-high transition-colors flex items-center justify-center text-[#2F4F4F] cursor-pointer active:scale-90"
          >
            <X size={18} />
          </button>
        </header>

        {/* Success Toast */}
        {toastMsg && (
          <div className="mx-6 mt-3 p-2.5 bg-[#3E6B44]/10 border border-[#3E6B44]/30 text-[#3E6B44] rounded-xl text-xs font-semibold text-center flex items-center justify-center gap-2 animate-bounce">
            <Check size={14} />
            {toastMsg}
          </div>
        )}

        {/* Scrollable Form Body */}
        <form onSubmit={handleSaveProfile} className="flex-1 overflow-y-auto p-6 space-y-5">
          
          {/* Section: Patient Photo Upload */}
          <div className="flex flex-col items-center mb-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full overflow-hidden bg-cc-light-sage border-4 border-white shadow-lg flex items-center justify-center">
                <img 
                  id="patient-preview"
                  src={photoUrl || '/default-avatar.svg'} 
                  alt={fullName}
                  className="w-full h-full object-cover" 
                />
              </div>
              <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-cc-deep-teal flex items-center justify-center cursor-pointer shadow-md hover:bg-[#23423E] transition-all">
                <CameraIcon className="w-4 h-4 text-white" />
                <input 
                  type="file" 
                  accept="image/*" 
                  capture="environment" 
                  className="hidden" 
                  onChange={handlePhotoUpload} 
                />
              </label>
            </div>
            <p className="cc-caption text-cc-medium-teal mt-2 font-medium">Patient photo</p>
          </div>

          {/* Card 1: Basic Demographics */}
          <div className="bg-white p-4 rounded-[16px] border border-outline-variant/15 shadow-xs space-y-3">
            <h4 className="font-sans text-xs font-bold text-[#2F4F4F] uppercase tracking-wider flex items-center gap-1.5">
              <User size={14} className="text-[#3F6E68]" />
              Basic Demographics
            </h4>

            {/* Full Name */}
            <div className="space-y-1">
              <label className="font-sans text-xs font-semibold text-[#52796F] block">Patient Full Name</label>
              <input 
                type="text" 
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="cc-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Date of Birth */}
              <div className="space-y-1">
                <label className="font-sans text-xs font-semibold text-[#52796F] block">Date of Birth</label>
                <input 
                  type="date" 
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="cc-input"
                />
              </div>

              {/* Gender */}
              <div className="space-y-1">
                <label className="font-sans text-xs font-semibold text-[#52796F] block">Gender</label>
                <select 
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="cc-input"
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Blood Type */}
              <div className="space-y-1">
                <label className="font-sans text-xs font-semibold text-[#52796F] block">Blood Type</label>
                <select 
                  value={bloodType}
                  onChange={(e) => setBloodType(e.target.value)}
                  className="cc-input"
                >
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="unknown">Unknown</option>
                </select>
              </div>

              {/* Weight */}
              <div className="space-y-1">
                <label className="font-sans text-xs font-semibold text-[#52796F] block">Weight (kg)</label>
                <input 
                  type="number" 
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="cc-input"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Allergies */}
          <div className="bg-white p-4 rounded-[16px] border border-outline-variant/15 shadow-xs space-y-2">
            <label className="font-sans text-xs font-bold text-[#2F4F4F] uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert size={14} className="text-[#A5342A]" />
              Known Allergies
            </label>
            <textarea 
              rows={3}
              value={allergiesText}
              onChange={(e) => setAllergiesText(e.target.value)}
              placeholder="e.g. Penicillin, Peanuts"
              className="cc-input resize-none"
            />
          </div>

          {/* Card 3: Chronic Diseases / Conditions */}
          <div className="bg-white p-4 rounded-[16px] border border-outline-variant/15 shadow-xs space-y-2">
            <label className="font-sans text-xs font-bold text-[#2F4F4F] uppercase tracking-wider flex items-center gap-1.5">
              <Activity size={14} className="text-[#3F6E68]" />
              Chronic Diseases / Conditions
            </label>
            <textarea 
              rows={3}
              value={chronicConditionsText}
              onChange={(e) => setChronicConditionsText(e.target.value)}
              placeholder="e.g. Diabetes, Hypertension, Dementia"
              className="cc-input resize-none"
            />
          </div>

          {/* Card 4: Current Medications */}
          <div className="bg-white p-4 rounded-[16px] border border-outline-variant/15 shadow-xs space-y-2">
            <label className="font-sans text-xs font-bold text-[#2F4F4F] uppercase tracking-wider flex items-center gap-1.5">
              <Pill size={14} className="text-[#E0B16E]" />
              Current Medications
            </label>
            <textarea 
              rows={3}
              value={medicationsText}
              onChange={(e) => setMedicationsText(e.target.value)}
              placeholder="e.g. Donepezil 5mg (Morning), Amlodipine 5mg (Evening)"
              className="cc-input resize-none"
            />
          </div>

          {/* Card 5: Emergency Contact */}
          <div className="bg-white p-4 rounded-[16px] border border-outline-variant/15 shadow-xs space-y-3">
            <h4 className="font-sans text-xs font-bold text-[#2F4F4F] uppercase tracking-wider flex items-center gap-1.5">
              <Phone size={14} className="text-[#3E6B44]" />
              Emergency Contact
            </h4>

            <div className="space-y-1">
              <label className="font-sans text-xs font-semibold text-[#52796F] block">Contact Name</label>
              <input 
                type="text" 
                value={emergencyName}
                onChange={(e) => setEmergencyName(e.target.value)}
                className="cc-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-sans text-xs font-semibold text-[#52796F] block">Relationship</label>
                <input 
                  type="text" 
                  value={emergencyRelationship}
                  onChange={(e) => setEmergencyRelationship(e.target.value)}
                  className="cc-input"
                />
              </div>

              <div className="space-y-1">
                <label className="font-sans text-xs font-semibold text-[#52796F] block">Phone Number</label>
                <input 
                  type="tel" 
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  className="cc-input"
                />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <button
            type="submit"
            className="cc-btn-primary w-full h-[56px] min-h-[56px] mt-4"
          >
            <span>Save Patient Details</span>
          </button>

        </form>

        {/* Regulatory footer */}
        <footer className="p-3 bg-white border-t border-outline-variant/10 text-center">
          <p className="font-sans text-[9px] text-[#52796F] italic">
            GDPR Art. 9 Secured Health Record • Encrypted within CareCircle
          </p>
        </footer>

      </div>
    </div>
  );
}
