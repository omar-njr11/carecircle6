import React, { useState, useEffect } from 'react';
import { ArrowLeft, MessageSquare, X } from 'lucide-react';
import { Message } from '../types';
import ChatBubble from './chat/ChatBubble';
import ChatInput from './chat/ChatInput';
import LightboxModal from './chat/LightboxModal';

interface NurseProfileProps {
  onBackToHome: () => void;
  messages: Message[];
  onSendMessage: (
    text: string, 
    attachmentType?: 'photo' | 'file' | 'voice', 
    attachmentName?: string,
    voiceDuration?: number,
    extraData?: any
  ) => void;
  initialMessageText?: string;
  onClearInitialMessage?: () => void;
  nurseName?: string;
  licenseNumber?: string;
  agencyName?: string;
  responseTime?: string;
  assignedSinceDate?: string;
  nursePhotoUrl?: string;
}

export default function NurseProfile({
  onBackToHome,
  messages,
  onSendMessage,
  initialMessageText,
  onClearInitialMessage,
  nurseName = 'Nurse Sarah Meyer',
  licenseNumber = 'LN-884920',
  agencyName = 'Berlin Care Partners',
  responseTime: initialResponseTime,
  assignedSinceDate = 'Jan 2026',
  nursePhotoUrl = 'https://lh3.googleusercontent.com/aida-public/AB6AXuBJNjRpfhxMuP0qnfT3byPe9EWqbuT5e1q0GWbxx2S2JyGjc0tXG8OdDCOIsjspd_Ez7r4ifPtQvxCmK4s7dYLM6R2SbLMDVPKDjR0L2rmCBk8munNOr2OrbLGYeT6-OnYkTjL6BEuA1TqQU5n35ghUVmproOAJr-vwrrOTqui9qTVROowmU17QtUewo32lvhf2r0veo5mJellVQClzSx8AZM4wL1BWX4P-u6SHfXDjKHIMsQscJHely23hFm7fLmajcGncfelzjA'
}: NurseProfileProps) {
  const [showChatModal, setShowChatModal] = useState(initialMessageText ? true : false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [calculatedResponseTime, setCalculatedResponseTime] = useState<string>(initialResponseTime || '1h 23m');

  useEffect(() => {
    let isMounted = true;
    fetch('/api/nurses/response-time?nurseId=sarah_nurse')
      .then(res => res.json())
      .then(data => {
        if (isMounted && data.formatted) {
          setCalculatedResponseTime(data.formatted);
        }
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, []);

  const responseTime = calculatedResponseTime;

  const handleChatSend = (
    text: string, 
    type: 'text' | 'photo' | 'voice' | 'file', 
    mediaUrl?: string, 
    extraData?: any
  ) => {
    onSendMessage(
      text, 
      type === 'text' ? undefined : type, 
      mediaUrl, 
      extraData?.duration, 
      extraData
    );
    if (onClearInitialMessage) onClearInitialMessage();
  };

  return (
    <div className="space-y-6 pb-28 animate-fade-in text-left max-w-xl mx-auto px-4 pt-4">
      {/* Lightbox Modal */}
      <LightboxModal imageUrl={lightboxUrl} onClose={() => setLightboxUrl(null)} />

      {/* Navigation Header */}
      <div className="flex items-center justify-between">
        <button 
          onClick={onBackToHome}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-[#F2F4F3] hover:bg-[#A8C5BC]/30 transition-colors active:scale-95 cursor-pointer text-[#2F4F4F]"
          title="Back to Care Home"
        >
          <ArrowLeft size={22} />
        </button>
      </div>

      {/* Section 1 — "Your Nurse" Card (ONLY THIS SECTION) */}
      <div className="bg-[#F2F4F3] rounded-[24px] p-6 border border-[#A8C5BC]/30 shadow-md flex flex-col items-center text-center space-y-3 relative overflow-hidden">
        
        {/* Header: "Your Nurse" (Poppins Light 22px, Slate Teal) */}
        <h1 className="font-sans font-light text-[22px] text-[#3F6E68] tracking-tight">
          Your Nurse
        </h1>

        {/* Nurse Photo: 96px circle, centered, PERMANENT Presence Ring (Amber 3px stroke, offset 4px, soft glow) */}
        <div className="relative my-2">
          <div className="w-[96px] h-[96px] rounded-full p-[4px] border-[3px] border-[#E0B16E] shadow-[0_0_16px_rgba(224,177,110,0.5)] bg-white flex items-center justify-center">
            <img 
              src={nursePhotoUrl} 
              alt={nurseName}
              className="w-full h-full object-cover rounded-full"
            />
          </div>
        </div>

        {/* Nurse Name: Poppins Bold 32px, Deep Teal */}
        <h2 className="font-sans font-bold text-[32px] text-[#2F4F4F] leading-tight tracking-tight">
          {nurseName}
        </h2>

        {/* Credentials: "Licensed Nurse · [license_number]" (Poppins Regular 16px, Medium Teal) */}
        <p className="font-sans font-normal text-[16px] text-[#52796F]">
          Licensed Nurse · {licenseNumber}
        </p>

        {/* Agency: "[Partner Agency Name]" (Poppins Regular 14px, Slate Teal) */}
        <p className="font-sans font-normal text-[14px] text-[#3F6E68]">
          {agencyName}
        </p>

        {/* Response Badge: "Usually replies within [X]" — Light Sage bg pill, Deep Teal text */}
        <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-[#A8C5BC]/40 border border-[#A8C5BC]/60 mt-1">
          <span className="font-sans font-medium text-[13px] text-[#2F4F4F]">
            Usually replies within {responseTime}
          </span>
        </div>

        {/* "Message your nurse" button: Deep Teal bg, white text, 56px height, full width, 16px radius */}
        <button
          onClick={() => setShowChatModal(true)}
          className="w-full h-[56px] min-h-[56px] bg-[#2F4F4F] hover:bg-[#23423E] text-white font-sans font-semibold text-[16px] rounded-[16px] flex items-center justify-center gap-2.5 shadow-md active:scale-[0.98] transition-all cursor-pointer mt-3"
        >
          <MessageSquare size={20} />
          <span>Message your nurse</span>
        </button>

        {/* Assigned since: "Supporting your family since [date]" (Poppins Regular 14px, Medium Teal) */}
        <p className="font-sans font-normal text-[14px] text-[#52796F] pt-2">
          Supporting your family since {assignedSinceDate}
        </p>

      </div>

      {/* Chat Thread Modal */}
      {showChatModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex flex-col justify-end sm:justify-center items-center p-0 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full h-[85vh] sm:h-[650px] flex flex-col border border-[#A8C5BC]/30 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-[#2F4F4F] text-white p-4 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-0.5 border-2 border-[#E0B16E] rounded-full w-9 h-9 flex-shrink-0">
                  <img 
                    className="w-full h-full object-cover rounded-full" 
                    src={nursePhotoUrl}
                    alt={nurseName} 
                  />
                </div>
                <div className="text-left">
                  <h3 className="font-sans text-sm font-extrabold leading-tight">{nurseName}</h3>
                  <p className="font-sans text-[10px] opacity-80 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E0B16E] animate-pulse" />
                    Replies in {responseTime}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowChatModal(false);
                  if (onClearInitialMessage) onClearInitialMessage();
                }}
                className="text-white hover:text-white/80 font-sans text-xs font-bold bg-white/10 px-3 py-1 rounded-full cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAF9]">
              {messages.length === 0 ? (
                <div className="text-center py-12 text-[#52796F] font-sans text-xs italic">
                  No past messages. Start typing below to speak with {nurseName}.
                </div>
              ) : (
                messages.map((msg) => (
                  <ChatBubble 
                    key={msg.id} 
                    message={msg} 
                    isNurse={false} 
                    onOpenLightbox={(url) => setLightboxUrl(url)} 
                  />
                ))
              )}
            </div>

            {/* Chat Input Footer */}
            <div className="p-3 bg-white border-t border-[#A8C5BC]/30 flex-shrink-0">
              <ChatInput 
                onSend={handleChatSend} 
                placeholder={`Ask ${nurseName.split(' ')[1] || 'nurse'} a question...`} 
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
