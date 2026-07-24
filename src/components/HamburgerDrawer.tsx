import React from 'react';
import { 
  User, 
  Users, 
  Trophy, 
  FileDown, 
  Settings, 
  HelpCircle, 
  LogOut, 
  X,
  ChevronRight,
  ShieldCheck,
  Camera as CameraIcon,
  Heart
} from 'lucide-react';

interface HamburgerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
  onTriggerExport: () => void;
  onLogout: () => void;
  userName?: string;
  userEmail?: string;
  userAvatarUrl?: string;
  onUpdateCaregiverPhoto?: (photoUrl: string) => void;
  onOpenPatientProfile?: () => void;
  lang?: 'en' | 'de';
}

export default function HamburgerDrawer({
  isOpen,
  onClose,
  onNavigate,
  onTriggerExport,
  onLogout,
  userName = 'Joanna Johnes',
  userEmail = 'joanna@carecircle.com',
  userAvatarUrl = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
  onUpdateCaregiverPhoto,
  onOpenPatientProfile,
  lang = 'en'
}: HamburgerDrawerProps) {
  if (!isOpen) return null;

  const updateCaregiverPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const dataUrl = evt.target?.result as string;
        if (onUpdateCaregiverPhoto) {
          onUpdateCaregiverPhoto(dataUrl);
        }
        // Send to Express backend API
        const formData = new FormData();
        formData.append('photo', file);
        fetch('/api/user/photo', { method: 'POST', body: formData }).catch(err => console.error(err));
      };
      reader.readAsDataURL(file);
    }
  };

  const menuItems = [
    {
      id: 'patient_profile',
      label: lang === 'de' ? 'Patientendetails & Akte' : 'Patient Details & Profile',
      path: '/app/patient-profile',
      icon: Heart,
      action: () => {
        if (onOpenPatientProfile) {
          onOpenPatientProfile();
        } else {
          onNavigate('profile');
        }
        onClose();
      }
    },
    {
      id: 'profile',
      label: lang === 'de' ? 'Mein Profil' : 'My Profile',
      path: '/app/profile',
      icon: User,
      action: () => {
        onNavigate('profile');
        onClose();
      }
    },
    {
      id: 'family',
      label: lang === 'de' ? 'Familienkreis' : 'Family Sharing',
      path: '/app/family',
      icon: Users,
      action: () => {
        onNavigate('family');
        onClose();
      }
    },
    {
      id: 'journey',
      label: lang === 'de' ? 'Pflegetagebuch & Meilensteine' : 'Care Journey',
      path: '/app/journey',
      icon: Trophy,
      action: () => {
        onNavigate('journey');
        onClose();
      }
    },
    {
      id: 'export',
      label: lang === 'de' ? 'Gesundheitsbericht exportieren' : 'Export Health Summary',
      path: '/app/export',
      icon: FileDown,
      action: () => {
        onTriggerExport();
        onClose();
      }
    },
    {
      id: 'settings',
      label: lang === 'de' ? 'Einstellungen' : 'Settings',
      path: '/app/settings',
      icon: Settings,
      action: () => {
        onNavigate('settings');
        onClose();
      }
    },
    {
      id: 'help',
      label: lang === 'de' ? 'Hilfe & Unterstützung' : 'Help & Support',
      path: '/app/help',
      icon: HelpCircle,
      action: () => {
        onNavigate('help');
        onClose();
      }
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex animate-fade-in">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/45 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Container */}
      <div className="relative w-80 max-w-[85vw] h-full bg-[#F2F4F3] text-on-surface z-10 shadow-2xl flex flex-col justify-between overflow-y-auto transform transition-transform duration-300 ease-out">
        
        <div>
          {/* Header Section with Changeable Caregiver Photo */}
          <div className="p-6 bg-cc-deep-teal relative flex items-start justify-between">
            <div className="flex flex-col">
              <div className="relative inline-block">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white bg-cc-light-sage flex items-center justify-center shadow-md">
                  <img 
                    src={userAvatarUrl || '/default-avatar.svg'} 
                    alt={userName}
                    className="w-full h-full object-cover" 
                  />
                </div>
                <label className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-white flex items-center justify-center cursor-pointer shadow hover:bg-slate-100 transition-colors">
                  <CameraIcon className="w-3 h-3 text-cc-deep-teal" />
                  <input type="file" accept="image/*" className="hidden" onChange={updateCaregiverPhoto} />
                </label>
              </div>
              <p className="cc-body text-white font-semibold mt-3 text-base">{userName}</p>
              <p className="cc-caption text-white/70">{userEmail}</p>
            </div>

            <button 
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
              title="Close Menu"
            >
              <X size={20} />
            </button>
          </div>

          {/* Menu Items */}
          <div className="py-4 px-3 space-y-1">
            {menuItems.map((item) => {
              const ItemIcon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-left hover:bg-surface-container-high/80 transition-all duration-150 group cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-[#2F4F4F]/8 flex items-center justify-center text-[#2F4F4F] group-hover:bg-[#2F4F4F] group-hover:text-white transition-colors">
                      <ItemIcon size={19} />
                    </div>
                    <span className="font-sans font-medium text-[15px] text-[#2F4F4F]">
                      {item.label}
                    </span>
                  </div>
                  <ChevronRight size={16} className="text-[#52796F]/60 group-hover:text-[#2F4F4F] transition-colors" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Logout & Footer */}
        <div className="p-4 border-t border-outline-variant/15 bg-surface-container-low/50">
          <button
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-left text-error hover:bg-error/10 transition-colors cursor-pointer font-sans font-semibold text-[15px]"
          >
            <div className="w-9 h-9 rounded-xl bg-error/10 flex items-center justify-center text-error">
              <LogOut size={19} />
            </div>
            <span>{lang === 'de' ? 'Abmelden' : 'Log Out'}</span>
          </button>

          <div className="mt-4 pt-3 text-center border-t border-outline-variant/10 flex items-center justify-center gap-1.5 text-[11px] text-[#52796F]">
            <ShieldCheck size={14} className="text-[#2F4F4F]" />
            <span className="font-sans font-medium">CareCircle • Encrypted Health Companion</span>
          </div>
        </div>

      </div>
    </div>
  );
}
