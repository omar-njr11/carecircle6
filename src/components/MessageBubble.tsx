import React, { useState, useRef } from 'react';
import { Play, Pause, FileText, Sparkles, AlertTriangle, PhoneCall } from 'lucide-react';
import { Message } from '../types';

export interface MessageBubbleProps {
  key?: string;
  message: Message;
  isNurse?: boolean;
  onOpenLightbox?: (mediaUrl: string) => void;
  lang?: 'en' | 'de';
  onTriggerExport?: () => void;
}

const DEFAULT_WAVEFORM_BARS = [30, 60, 45, 80, 50, 90, 70, 40, 65, 85, 30, 50, 75, 40, 60, 35, 80, 55, 40, 70];

export default function MessageBubble({ message, isNurse = false, onOpenLightbox, lang = 'en', onTriggerExport }: MessageBubbleProps) {
  const isOutgoing = isNurse 
    ? (message.senderRole === 'nurse' || message.senderRole === 'ops' || message.senderRole === 'partner_admin')
    : (message.senderRole === 'caregiver');
  const type = message.type || message.attachmentType || 'text';
  const mediaUrl = message.mediaUrl || message.attachmentUrl;
  const fileName = message.fileName || message.attachmentName || message.content;
  const fileSize = message.fileSize || 'PDF Document';
  const duration = message.duration || message.voiceDuration || 8;
  const caption = message.caption || (type === 'photo' && message.content !== 'Shared photo' ? message.content : '');

  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(true));
      }
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <div className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'} mb-3 text-left animate-fade-in`}>
      <div 
        className={`max-w-[280px] sm:max-w-[400px] rounded-[16px] p-3 shadow-xs ${
          isOutgoing ? 'bg-[#2F4F4F] text-white' : 'bg-white text-[#2F4F4F]'
        }`}
      >
        {/* Special AI Triage Report Card */}
        {message.triageVerdict ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 border-b border-current/20 pb-2">
              <Sparkles className="text-[#E0B16E] animate-pulse" size={16} />
              <span className="font-sans text-xs font-black uppercase tracking-wider">CareCircle AI Triage</span>
            </div>

            <div className="flex gap-3 items-start">
              <div className={`p-2 rounded-xl flex-shrink-0 text-white ${
                message.triageVerdict === 'ER' ? 'bg-red-500' : message.triageVerdict === 'CALL_NURSE' ? 'bg-[#E0B16E]' : 'bg-[#5B8C7A]'
              }`}>
                <AlertTriangle size={18} />
              </div>
              <div>
                <p className="font-sans text-xs font-bold mt-1 leading-snug">{message.triageExplanation}</p>
                {message.triageVerdict === 'ER' && (
                  <div className="pt-3 border-t border-current/20 space-y-2 mt-3">
                    <a href="tel:112" className="w-full min-h-[44px] bg-red-600 text-white rounded-xl flex items-center justify-center gap-2 px-3 text-xs font-black uppercase tracking-wider">
                      <PhoneCall size={16} />
                      <span>{lang === 'en' ? 'Call Emergency (112)' : 'Rettungsdienst anrufen (112)'}</span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Plain Text */}
            {type === 'text' && <p className="font-sans text-sm leading-relaxed">{message.content}</p>}

            {/* Photo Attachment */}
            {type === 'photo' && (
              <div>
                {mediaUrl && (
                  <img 
                    src={mediaUrl} 
                    className="rounded-xl max-w-full mb-2 object-cover max-h-60 w-full cursor-pointer hover:opacity-95 transition-opacity" 
                    alt="Shared photo" 
                    referrerPolicy="no-referrer"
                    onClick={() => onOpenLightbox && onOpenLightbox(mediaUrl)}
                  />
                )}
                {(caption || (message.content && message.content !== 'Shared photo')) && (
                  <p className="font-sans text-sm leading-relaxed">{caption || message.content}</p>
                )}
              </div>
            )}

            {/* Voice Message */}
            {type === 'voice' && (
              <div className="flex items-center gap-3 min-w-[200px]">
                {mediaUrl && <audio ref={audioRef} src={mediaUrl} onEnded={() => setIsPlaying(false)} className="hidden" />}
                <button type="button" onClick={togglePlay} className="w-10 h-10 rounded-full bg-[#E0B16E] flex items-center justify-center flex-shrink-0 cursor-pointer">
                  {isPlaying ? <Pause className="w-5 h-5 text-[#2F4F4F] fill-current" /> : <Play className="w-5 h-5 text-[#2F4F4F] fill-current ml-0.5" />}
                </button>
                <div className="flex-1">
                  <div className="h-8 flex items-end gap-0.5">
                    {DEFAULT_WAVEFORM_BARS.map((bar, i) => (
                      <div 
                        key={i} 
                        className={`w-1 bg-current rounded-full transition-all duration-300 ${isPlaying ? 'animate-pulse' : ''}`} 
                        style={{ height: `${bar}%`, opacity: isPlaying ? 0.9 : 0.6 }} 
                      />
                    ))}
                  </div>
                  <p className="font-sans text-[13px] mt-1 font-medium">{duration}s</p>
                </div>
              </div>
            )}

            {/* Document File Attachment */}
            {type === 'file' && (
              <div className="flex items-center gap-2 p-2 bg-[#A8C5BC]/20 rounded-xl">
                <FileText className="w-5 h-5 text-[#7FAAA2] flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-sans text-xs font-bold truncate">{fileName}</p>
                  <p className="font-sans text-[10px] opacity-75">{fileSize}</p>
                </div>
                {mediaUrl && (
                  <a href={mediaUrl} download={fileName} className="px-2.5 py-1 bg-white/20 text-current rounded-lg text-xs font-bold flex-shrink-0">
                    Download
                  </a>
                )}
              </div>
            )}

            <p className={`font-sans text-[11px] mt-1 ${isOutgoing ? 'text-white/60' : 'text-[#7FAAA2]'}`}>
              {message.createdAt}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
