'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TOUR_STOPS } from '@/data/tour';
import { useExplorerStore } from '@/store/useExplorerStore';

function pickPreferredVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredPatterns = [
    /Google UK English Female/i,
    /Microsoft Aria/i,
    /Microsoft Neerja/i,
    /Samantha/i,
    /Google US English/i,
    /Microsoft Jenny/i,
    /Daniel/i,
  ];
  for (const pat of preferredPatterns) {
    const match = voices.find((v) => pat.test(v.name));
    if (match) return match;
  }
  return voices.find((v) => v.lang.toLowerCase().startsWith('en')) ?? voices[0];
}

export function TourHud() {
  const tourActive = useExplorerStore((s) => s.tourActive);
  const tourIndex = useExplorerStore((s) => s.tourIndex);
  const tourPaused = useExplorerStore((s) => s.tourPaused);
  const tourVoiceEnabled = useExplorerStore((s) => s.tourVoiceEnabled);
  const stopTour = useExplorerStore((s) => s.stopTour);
  const setTourIndex = useExplorerStore((s) => s.setTourIndex);
  const nextTourStop = useExplorerStore((s) => s.nextTourStop);
  const prevTourStop = useExplorerStore((s) => s.prevTourStop);
  const toggleTourPaused = useExplorerStore((s) => s.toggleTourPaused);
  const toggleTourVoice = useExplorerStore((s) => s.toggleTourVoice);
  const showToast = useExplorerStore((s) => s.showToast);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedAtRef = useRef(0);
  const speechDoneRef = useRef(true);
  const cancelledRef = useRef(false);

  useEffect(() => {
    setSpeechSupported(
      typeof window !== 'undefined' && 'speechSynthesis' in window
    );
  }, []);

  // Speak active stop narration & auto-advance cleanly when both audio and minDuration finish
  useEffect(() => {
    const clearTimers = () => {
      if (advanceTimerRef.current) {
        clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
    };
    const cancelSpeech = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsSpeaking(false);
    };

    if (!tourActive) {
      cancelledRef.current = true;
      clearTimers();
      cancelSpeech();
      return;
    }

    const stop = TOUR_STOPS[tourIndex];
    if (!stop) return;

    if (tourPaused) {
      cancelledRef.current = true;
      clearTimers();
      cancelSpeech();
      return;
    }

    cancelledRef.current = false;
    mountedAtRef.current = Date.now();
    speechDoneRef.current = false;

    const scheduleAdvance = () => {
      if (cancelledRef.current) return;
      clearTimers();
      const elapsed = Date.now() - mountedAtRef.current;
      const wait = Math.max(900, stop.minDurationMs - elapsed);
      advanceTimerRef.current = setTimeout(() => {
        if (cancelledRef.current) return;
        if (tourIndex < TOUR_STOPS.length - 1) {
          nextTourStop();
        } else {
          stopTour();
          showToast('Tour finished — click any floor to explore');
        }
      }, wait);
    };

    if (
      tourVoiceEnabled &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      cancelSpeech();
      const utter = new SpeechSynthesisUtterance(stop.narration);
      const voice = pickPreferredVoice();
      if (voice) utter.voice = voice;
      utter.rate = 0.96;
      utter.pitch = 1.0;

      utter.onstart = () => {
        if (!cancelledRef.current) setIsSpeaking(true);
      };
      utter.onend = () => {
        if (cancelledRef.current) return;
        setIsSpeaking(false);
        speechDoneRef.current = true;
        scheduleAdvance();
      };
      utter.onerror = () => {
        if (cancelledRef.current) return;
        setIsSpeaking(false);
        speechDoneRef.current = true;
        scheduleAdvance();
      };

      try {
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
        scheduleAdvance();
      }
    } else {
      cancelSpeech();
      speechDoneRef.current = true;
      scheduleAdvance();
    }

    return () => {
      cancelledRef.current = true;
      clearTimers();
      cancelSpeech();
    };
  }, [
    nextTourStop,
    showToast,
    stopTour,
    tourActive,
    tourIndex,
    tourPaused,
    tourVoiceEnabled,
  ]);

  if (!tourActive) return null;

  const stop = TOUR_STOPS[tourIndex];
  const progressPct = ((tourIndex + 1) / TOUR_STOPS.length) * 100;

  return (
    <div className="fixed bottom-[calc(18px+env(safe-area-inset-bottom,0px))] left-1/2 z-40 w-[min(640px,calc(100%-24px))] -translate-x-1/2 border border-[#c9ae86]/45 bg-[#171412]/94 shadow-[0_20px_56px_rgba(0,0,0,0.6)] backdrop-blur-xl">
      {/* Top progress hairline */}
      <div className="h-[2px] w-full bg-[#f4f1ec]/10">
        <div
          className="h-full bg-[#c9ae86] transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-3.5 sm:px-5 sm:py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c9ae86]">
              <span>
                0{tourIndex + 1} / 0{TOUR_STOPS.length}
              </span>
              <span className="h-px w-3 bg-[#c9ae86]/60" />
              <span className="truncate text-[#dfd0b4]">{stop.label}</span>
              {isSpeaking && (
                <span
                  aria-label="Narrating"
                  className="ml-1 inline-flex items-end gap-[2px] h-3"
                >
                  <span className="w-[2px] h-2 animate-pulse bg-[#c9ae86]" />
                  <span className="w-[2px] h-3 animate-pulse bg-[#e4cfa9] [animation-delay:150ms]" />
                  <span className="w-[2px] h-1.5 animate-pulse bg-[#c9ae86] [animation-delay:300ms]" />
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#f4f1ec] sm:text-[13px]">
              {stop.caption}
            </p>
          </div>
        </div>

        {/* Bottom controls & chapter dots */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#f4f1ec]/10 pt-2.5">
          <div className="flex items-center gap-1.5">
            {TOUR_STOPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Jump to ${s.label}`}
                title={s.label}
                onClick={() => setTourIndex(idx)}
                className={`h-1.5 transition-all ${
                  idx === tourIndex
                    ? 'w-5 bg-[#c9ae86]'
                    : idx < tourIndex
                      ? 'w-2 bg-[#c9ae86]/50'
                      : 'w-2 bg-[#f4f1ec]/20 hover:bg-[#f4f1ec]/45'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={prevTourStop}
              disabled={tourIndex === 0}
              aria-label="Previous stop"
              className="flex h-7 w-7 items-center justify-center border border-[#f4f1ec]/15 text-[#f4f1ec] hover:border-[#c9ae86]/60 disabled:opacity-30"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={toggleTourPaused}
              aria-label={tourPaused ? 'Resume tour' : 'Pause tour'}
              className="flex h-7 w-7 items-center justify-center border border-[#f4f1ec]/15 text-[#f4f1ec] hover:border-[#c9ae86]/60"
            >
              {tourPaused ? (
                <Play className="h-3 w-3 fill-current" />
              ) : (
                <Pause className="h-3 w-3" />
              )}
            </button>
            <button
              type="button"
              onClick={nextTourStop}
              disabled={tourIndex === TOUR_STOPS.length - 1}
              aria-label="Next stop"
              className="flex h-7 w-7 items-center justify-center border border-[#f4f1ec]/15 text-[#f4f1ec] hover:border-[#c9ae86]/60 disabled:opacity-30"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-[#f4f1ec]/15" />
            {speechSupported && (
              <button
                type="button"
                onClick={toggleTourVoice}
                aria-label={tourVoiceEnabled ? 'Mute voiceover' : 'Unmute voiceover'}
                title={tourVoiceEnabled ? 'Mute voiceover' : 'Enable voiceover'}
                className={`inline-flex h-7 items-center gap-1 border px-2 text-[10.5px] font-medium uppercase tracking-[0.06em] ${
                  tourVoiceEnabled
                    ? 'border-[#c9ae86]/60 bg-[#c9ae86]/15 text-[#dfd0b4]'
                    : 'border-[#f4f1ec]/15 text-[#8b8073] hover:text-[#f4f1ec]'
                }`}
              >
                {tourVoiceEnabled ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Voice</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Muted</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={stopTour}
              className="btn-gold inline-flex h-7 items-center gap-1 px-2.5 text-[10.5px] uppercase tracking-[0.06em]"
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              Exit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
