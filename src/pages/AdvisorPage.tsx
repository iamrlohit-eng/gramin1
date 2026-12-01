import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  History,
  Loader2,
  Lock,
  MapPin,
  Mic,
  MicOff,
  RotateCcw,
  Square,
  Trees,
  Volume2,
} from 'lucide-react';
import { TermsConsentGate } from '../components/TermsConsentGate';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  COUNTRIES,
  INDIAN_STATES,
  STATE_DISTRICT_PRESETS,
} from '../data/govtYojanas';
import {
  AdvisorRequestPayload,
  AreaType,
  BusinessStage,
  CategoryOption,
  DPRGenerateResponse,
  LanguageCode,
  LocalApplicantPii,
} from '../types/dpr';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const PROGRESS_STEPS: Record<LanguageCode, string[]> = {
  en: [
    'Analyzing Local Market',
    'Structuring Financials',
    'Verifying Scheme Rules',
    'Compiling Bank DPR...',
  ],
  kn: [
    'ಸ್ಥಳೀಯ ಮಾರುಕಟ್ಟೆ ವಿಶ್ಲೇಷಣೆ',
    'ಹಣಕಾಸು ವಿವರಗಳ ರಚನೆ',
    'ಯೋಜನೆ ನಿಯಮಗಳ ಪರಿಶೀಲನೆ',
    'ಬ್ಯಾಂಕ್ DPR ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...',
  ],
  hi: [
    'स्थानीय बाजार विश्लेषण',
    'वित्तीय संरचना तैयार करना',
    'योजना नियमों की जांच',
    'बैंक DPR संकलित हो रही है...',
  ],
};

function getFriendlyApiError(
  language: LanguageCode,
  status?: number,
  serverMsg?: string,
  isTimeout = false
): string {
  if (status === 422) {
    if (language === 'kn') {
      return 'ದಯವಿಟ್ಟು ವ್ಯಾಪಾರದ ವಿವರ, ಜಿಲ್ಲೆ, ಬಜೆಟ್ ಮತ್ತು ಸ್ವಂತ ಬಂಡವಾಳವನ್ನು ಸರಿಯಾಗಿ ಪರಿಶೀಲಿಸಿ.';
    }
    if (language === 'hi') {
      return 'कृपया व्यवसाय विवरण, जिला, बजट और स्वयं योगदान की जानकारी जांचें।';
    }
    return serverMsg
      ? `Please check your project inputs: ${serverMsg}`
      : 'Please check your project inputs and try again.';
  }
  if (status === 403) {
    if (language === 'kn') {
      return serverMsg || 'ವರದಿ ಸಿದ್ಧಪಡಿಸಲು ದಯವಿಟ್ಟು ನಿಯಮಗಳು ಮತ್ತು ಗೌಪ್ಯತಾ ನೀತಿಗೆ ಸಮ್ಮತಿಸಿ.';
    }
    if (language === 'hi') {
      return serverMsg || 'रिपोर्ट बनाने से पहले कृपया नियम और गोपनीयता नीति से सहमत हों।';
    }
    return serverMsg || 'Please agree to the Terms & Conditions and Privacy Policy before generating your report.';
  }
  if (status === 429) {
    if (language === 'kn') {
      return 'ಬಹಳಷ್ಟು ವಿನಂತಿಗಳು ಬಂದಿವೆ. ದಯವಿಟ್ಟು ಕೆಲವು ಸೆಕೆಂಡುಗಳ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.';
    }
    if (language === 'hi') {
      return 'बहुत अधिक अनुरोध भेजे गए हैं। कृपया कुछ सेकंड प्रतीक्षा करें और पुनः प्रयास करें।';
    }
    return serverMsg || 'Too many report requests right now. Please wait a few seconds and try again.';
  }
  if (isTimeout) {
    if (language === 'kn') {
      return 'ವರದಿ ಸಿದ್ಧಪಡಿಸಲು ಹೆಚ್ಚು ಸಮಯ ತೆಗೆದುಕೊಂಡಿತು. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.';
    }
    if (language === 'hi') {
      return 'रिपोर्ट तैयार करने में अधिक समय लग गया। कृपया पुनः प्रयास करें।';
    }
    return 'Report compilation timed out. Please try again in a moment.';
  }
  if (language === 'kn') {
    return 'ವರದಿ ಸಿದ್ಧಪಡಿಸುವಾಗ ತಾತ್ಕಾಲಿಕ ದೋಷ ಉಂಟಾಗಿದೆ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.';
  }
  if (language === 'hi') {
    return 'रिपोर्ट तैयार करने में अस्थायी समस्या आई है। कृपया कुछ क्षण बाद पुनः प्रयास करें।';
  }
  return serverMsg
    ? `Could not compile your bank-ready report: ${serverMsg}`
    : 'Could not compile your bank-ready report right now. Please try again in a moment.';
}

const PRESET_BUDGETS = [50000, 80000, 150000];

interface QuickExampleItem {
  text: string;
  recommendedBudget: number;
}

const QUICK_IDEAS: Record<LanguageCode, QuickExampleItem[]> = {
  en: [
    {
      text: 'ದಾವಣಗೆರೆ ಶೇಂಗಾ ಎಣ್ಣೆ ಘಟಕ (Cold-pressed groundnut oil unit in Davangere)',
      recommendedBudget: 150000,
    },
    {
      text: 'Tailoring & blouse stitching unit with 2 sewing machines',
      recommendedBudget: 80000,
    },
    {
      text: 'Dairy farming unit with 2 high-yield cows',
      recommendedBudget: 150000,
    },
    {
      text: 'Millet flour mill and snacks packaging unit',
      recommendedBudget: 120000,
    },
  ],
  kn: [
    {
      text: 'ದಾವಣಗೆರೆ ಶೇಂಗಾ ಎಣ್ಣೆ ಘಟಕ (Cold-pressed groundnut oil unit in Davangere)',
      recommendedBudget: 150000,
    },
    {
      text: '2 ಹೊಲಿಗೆ ಯಂತ್ರಗಳೊಂದಿಗೆ ಟೈಲರಿಂಗ್ ಮತ್ತು ಬ್ಲೌಸ್ ಸ್ಟಿಚಿಂಗ್ ಘಟಕ',
      recommendedBudget: 80000,
    },
    {
      text: '2 ಅಧಿಕ ಇಳುವರಿ ಹಸುಗಳೊಂದಿಗೆ ಗ್ರಾಮೀಣ ಹೈನುಗಾರಿಕೆ ಘಟಕ',
      recommendedBudget: 150000,
    },
    {
      text: 'ಸಿರಿಧಾನ್ಯ ಹಿಟ್ಟಿನ ಗಿರಣಿ ಮತ್ತು ತಿಂಡಿ ಪ್ಯಾಕಿಂಗ್ ಘಟಕ',
      recommendedBudget: 120000,
    },
  ],
  hi: [
    {
      text: 'ದಾವಣಗೆರೆ ಶೇಂಗಾ ಎಣ್ಣೆ ಘಟಕ (Cold-pressed groundnut oil unit in Davangere)',
      recommendedBudget: 150000,
    },
    {
      text: '2 सिलाई मशीनों के साथ टेलरिंग और ब्लाउज सिलाई इकाई',
      recommendedBudget: 80000,
    },
    {
      text: '2 दुधारू गायों के साथ ग्रामीण डेयरी और दूध आपूर्ति इकाई',
      recommendedBudget: 150000,
    },
    {
      text: 'मिलेट आटा चक्की और नमकीन पैकिंग इकाई',
      recommendedBudget: 120000,
    },
  ],
};

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [subIndex: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

const MAX_LISTENING_SECONDS = 300; // 5 minutes continuous listening capacity

function joinSpeechParts(base: string, addition: string): string {
  const a = base.trim();
  const b = addition.trim();
  if (!a) return b;
  if (!b) return a;
  return `${a} ${b}`;
}

function splitSpeechChunks(text: string, maxLen = 150): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?।,;:])\s+/);
  const chunks: string[] = [];
  for (const s of sentences) {
    const part = s.trim();
    if (!part) continue;
    if (part.length <= maxLen) {
      chunks.push(part);
      continue;
    }
    const words = part.split(' ');
    let cur = '';
    for (const w of words) {
      if (!cur) cur = w.slice(0, maxLen);
      else if (cur.length + 1 + w.length <= maxLen) cur = `${cur} ${w}`;
      else {
        chunks.push(cur);
        cur = w.slice(0, maxLen);
      }
    }
    if (cur) chunks.push(cur);
  }
  return chunks;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getVoiceHintMessage(lang: LanguageCode, code: string): string {
  if (code === 'not-allowed' || code === 'service-not-allowed') {
    if (lang === 'kn') {
      return 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಬ್ರೌಸರ್ ವಿಳಾಸ ಪಟ್ಟಿಯಲ್ಲಿ ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿಸಿ.';
    }
    if (lang === 'hi') {
      return 'माइक्रोफ़ोन की अनुमति अस्वीकार की गई। कृपया ब्राउज़र में माइक्रोफ़ोन की अनुमति दें।';
    }
    return 'Microphone permission was denied. Please allow mic access in your browser bar and try again.';
  }
  if (code === 'audio-capture') {
    if (lang === 'kn') {
      return 'ಯಾವುದೇ ಮೈಕ್ರೊಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಮೈಕ್ ಪರಿಶೀಲಿಸಿ.';
    }
    if (lang === 'hi') {
      return 'कोई माइक्रोफ़ोन नहीं मिला। कृपया अपना माइक कनेक्शन जांचें।';
    }
    return 'No microphone was detected. Please check your device microphone.';
  }
  if (code === 'network') {
    if (lang === 'kn') {
      return 'ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆಗೆ ಸಕ್ರಿಯ ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಅಗತ್ಯವಿದೆ.';
    }
    if (lang === 'hi') {
      return 'वॉइस पहचान के लिए सक्रिय इंटरनेट कनेक्शन आवश्यक है।';
    }
    return 'Speech recognition needs an active internet connection. Please check your connection or type above.';
  }
  return '';
}

function defaultContributionPctForCategory(cat: CategoryOption): number {
  return cat === 'Women' || cat === 'SC/ST' ? 5 : 10;
}

export const AdvisorPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { token, isAuthenticated, hasAcceptedTerms, fetchReportHistory } = useAuth();
  const navigate = useNavigate();

  const [historySummary, setHistorySummary] = useState<{
    total: number;
    latestBusiness?: string;
    latestAuditId?: string;
  }>({ total: 0 });

  // Business Idea & Audio Accessibility
  const [userQuery, setUserQuery] = useState('');
  const [isSpeakingGuide, setIsSpeakingGuide] = useState(false);

  // Ordered User Address: Country -> State -> District -> Village & Pincode
  const [country, setCountry] = useState('India');
  const [stateName, setStateName] = useState('Karnataka');
  const [district, setDistrict] = useState('Davangere');
  const [village, setVillage] = useState('');
  const [pincode, setPincode] = useState('');

  // Business Stage & Financial Structuring
  const [businessStage, setBusinessStage] = useState<BusinessStage>('new');
  const [areaType, setAreaType] = useState<AreaType>('rural');
  const [budget, setBudget] = useState<number>(80000);
  const [customBudget, setCustomBudget] = useState<string>('');
  const [category, setCategory] = useState<CategoryOption>('Women');
  const [ownContributionPct, setOwnContributionPct] = useState<number>(5);

  // Local-only PII fields (strictly stored in sessionStorage, never sent in API JSON)
  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');

  // Voice Speech API state
  const [isListening, setIsListening] = useState(false);
  const [listeningSeconds, setListeningSeconds] = useState(0);
  const [voiceError, setVoiceError] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [ttsSupported] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldStayListeningRef = useRef(false);
  const committedTranscriptRef = useRef('');
  const sessionFinalRef = useRef('');
  const sessionInterimRef = useRef('');
  const restartTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);

  const guideAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsSessionIdRef = useRef(0);
  const availableVoicesRef = useRef<SpeechSynthesisVoice[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [formError, setFormError] = useState('');

  const stopAudioGuide = () => {
    ttsSessionIdRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (guideAudioRef.current) {
      try {
        guideAudioRef.current.pause();
        guideAudioRef.current.currentTime = 0;
      } catch {
        // Ignore audio element cleanup errors
      }
      guideAudioRef.current = null;
    }
    setIsSpeakingGuide(false);
  };

  const stopVoiceListening = () => {
    shouldStayListeningRef.current = false;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (elapsedTimerRef.current !== null) {
      window.clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSpeechSupported(false);
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const refreshVoices = () => {
        availableVoicesRef.current = window.speechSynthesis.getVoices();
      };
      refreshVoices();
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }

    // Pre-fill local PII if already entered in this session
    try {
      const savedPii = window.sessionStorage.getItem('graminartha_local_pii');
      if (savedPii) {
        const parsed = JSON.parse(savedPii) as LocalApplicantPii;
        const storedName = parsed.name ?? parsed.applicantName ?? '';
        const storedPhone = parsed.phone ?? parsed.applicantPhone ?? '';
        if (storedName) setApplicantName(storedName);
        if (storedPhone) setApplicantPhone(storedPhone);
      }
    } catch {
      // Ignore storage error
    }

    return () => {
      stopVoiceListening();
      stopAudioGuide();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  // Stop audio guide & active listening cleanly if user switches language
  useEffect(() => {
    stopAudioGuide();
    if (shouldStayListeningRef.current) {
      stopVoiceListening();
    }
  }, [language]);

  useEffect(() => {
    if (!isAuthenticated || !hasAcceptedTerms) return;
    let active = true;
    void fetchReportHistory().then((res) => {
      if (!active || !res) return;
      setHistorySummary({
        total: res.myTotalGenerated,
        latestBusiness: res.latestReport?.business_type,
        latestAuditId: res.latestReport?.audit_id,
      });
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated, hasAcceptedTerms, fetchReportHistory]);

  // Advance accessible multi-step progress loader smoothly while generating DPR
  useEffect(() => {
    if (!isSubmitting) {
      setActiveStepIndex(0);
      return;
    }
    setActiveStepIndex(0);
    const t1 = window.setTimeout(() => setActiveStepIndex(1), 650);
    const t2 = window.setTimeout(() => setActiveStepIndex(2), 1400);
    const t3 = window.setTimeout(() => setActiveStepIndex(3), 2200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [isSubmitting]);

  const playServerTtsFallback = async (text: string, lang: LanguageCode, sessionId: number) => {
    try {
      const url = `${API_BASE}/api/v1/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(text)}`;
      const audio = new Audio(url);
      guideAudioRef.current = audio;

      audio.onended = () => {
        if (ttsSessionIdRef.current === sessionId) {
          setIsSpeakingGuide(false);
          guideAudioRef.current = null;
        }
      };
      audio.onerror = () => {
        if (ttsSessionIdRef.current === sessionId) {
          setIsSpeakingGuide(false);
          guideAudioRef.current = null;
        }
      };

      await audio.play();
      if (ttsSessionIdRef.current !== sessionId) {
        audio.pause();
        audio.currentTime = 0;
      }
    } catch {
      if (ttsSessionIdRef.current === sessionId) {
        setIsSpeakingGuide(false);
        guideAudioRef.current = null;
      }
    }
  };

  const toggleAudioGuide = () => {
    if (isSpeakingGuide) {
      stopAudioGuide();
      return;
    }

    stopAudioGuide();
    const sessionId = ttsSessionIdRef.current;
    const text = t.guideVoiceScript;
    const bcp47 = language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    const shortLang = language;

    setIsSpeakingGuide(true);

    const hasBrowserSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
    const voices = hasBrowserSpeech
      ? availableVoicesRef.current.length > 0
        ? availableVoicesRef.current
        : window.speechSynthesis.getVoices()
      : [];

    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(`${shortLang}-`)) ||
      voices.find((v) => v.lang.toLowerCase() === shortLang);

    // If browser has no matching OS/cloud voice (common for Kannada kn-IN on desktop), play real MP3 audio directly
    if (!hasBrowserSpeech || !matchedVoice) {
      void playServerTtsFallback(text, language, sessionId);
      return;
    }

    const chunks = splitSpeechChunks(text, 150);
    if (chunks.length === 0) {
      setIsSpeakingGuide(false);
      return;
    }

    let chunkIndex = 0;
    let startedAnyChunk = false;

    const watchdogTimer = window.setTimeout(() => {
      if (!startedAnyChunk && ttsSessionIdRef.current === sessionId) {
        window.speechSynthesis.cancel();
        void playServerTtsFallback(text, language, sessionId);
      }
    }, 1500);

    const speakNextChunk = () => {
      if (ttsSessionIdRef.current !== sessionId) {
        window.clearTimeout(watchdogTimer);
        return;
      }
      if (chunkIndex >= chunks.length) {
        window.clearTimeout(watchdogTimer);
        setIsSpeakingGuide(false);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex]);
      utterance.voice = matchedVoice;
      utterance.lang = matchedVoice.lang || bcp47;
      utterance.rate = 0.94;

      utterance.onstart = () => {
        startedAnyChunk = true;
        window.clearTimeout(watchdogTimer);
      };
      utterance.onend = () => {
        if (ttsSessionIdRef.current !== sessionId) return;
        chunkIndex += 1;
        speakNextChunk();
      };
      utterance.onerror = () => {
        window.clearTimeout(watchdogTimer);
        if (ttsSessionIdRef.current !== sessionId) return;
        window.speechSynthesis.cancel();
        if (!startedAnyChunk) {
          void playServerTtsFallback(text, language, sessionId);
        } else {
          setIsSpeakingGuide(false);
        }
      };

      window.speechSynthesis.speak(utterance);
    };

    speakNextChunk();
  };

  const startRecognitionSession = (
    SpeechRec: new () => SpeechRecognitionLike,
    targetLang: string
  ) => {
    if (!shouldStayListeningRef.current) return;

    const recognition = new SpeechRec();
    recognition.lang = targetLang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    sessionFinalRef.current = '';
    sessionInterimRef.current = '';

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = 0; i < event.results.length; i++) {
        const transcript = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalChunk = joinSpeechParts(finalChunk, transcript);
        } else {
          interimChunk = joinSpeechParts(interimChunk, transcript);
        }
      }
      sessionFinalRef.current = finalChunk;
      sessionInterimRef.current = interimChunk;
      const liveText = joinSpeechParts(
        committedTranscriptRef.current,
        joinSpeechParts(finalChunk, interimChunk)
      );
      setUserQuery(liveText);
      if (formError) setFormError('');
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      const errCode = event?.error || '';
      // Recoverable pause/abort errors auto-resume cleanly in onend to preserve long listening capacity
      if (errCode === 'no-speech' || errCode === 'aborted') {
        return;
      }
      const msg = getVoiceHintMessage(language, errCode);
      if (msg) setVoiceError(msg);
      stopVoiceListening();
    };

    recognition.onend = () => {
      const sessionSpoken = joinSpeechParts(sessionFinalRef.current, sessionInterimRef.current);
      if (sessionSpoken) {
        committedTranscriptRef.current = joinSpeechParts(
          committedTranscriptRef.current,
          sessionSpoken
        );
        sessionFinalRef.current = '';
        sessionInterimRef.current = '';
        setUserQuery(committedTranscriptRef.current);
      }

      if (shouldStayListeningRef.current) {
        restartTimerRef.current = window.setTimeout(() => {
          if (shouldStayListeningRef.current) {
            startRecognitionSession(SpeechRec, targetLang);
          }
        }, 150);
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      stopVoiceListening();
    }
  };

  const toggleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setSpeechSupported(false);
      return;
    }

    if (isListening) {
      stopVoiceListening();
      return;
    }

    setVoiceError('');
    committedTranscriptRef.current = userQuery.trim();
    sessionFinalRef.current = '';
    shouldStayListeningRef.current = true;
    setListeningSeconds(0);
    setIsListening(true);

    const startedAt = Date.now();
    elapsedTimerRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setListeningSeconds(elapsed);
      if (elapsed >= MAX_LISTENING_SECONDS) {
        stopVoiceListening();
      }
    }, 500);

    const targetLang = language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    startRecognitionSession(SpeechRec, targetLang);
  };

  const handleStateChange = (nextState: string) => {
    setStateName(nextState);
    const presets = STATE_DISTRICT_PRESETS[nextState];
    if (presets && presets.length > 0) {
      setDistrict(presets[0]);
    } else {
      setDistrict('');
    }
  };

  const handlePincodeChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 6);
    setPincode(digitsOnly);
    if (formError) setFormError('');
  };

  const handleQuickIdeaSelect = (item: QuickExampleItem) => {
    if (isListening) {
      stopVoiceListening();
    }
    committedTranscriptRef.current = item.text;
    setUserQuery(item.text);
    setFormError('');
    if (PRESET_BUDGETS.includes(item.recommendedBudget)) {
      setBudget(item.recommendedBudget);
      setCustomBudget('');
    } else {
      setBudget(item.recommendedBudget);
      setCustomBudget(String(item.recommendedBudget));
    }
  };

  const handlePresetBudgetSelect = (amount: number) => {
    setBudget(amount);
    setCustomBudget('');
    setFormError('');
  };

  const handleCustomBudgetChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    setCustomBudget(clean);
    if (clean) {
      setBudget(Number(clean));
    }
  };

  const handleCategorySelect = (nextCategory: CategoryOption) => {
    setCategory(nextCategory);
    setOwnContributionPct(defaultContributionPctForCategory(nextCategory));
  };

  const activeBudget = useMemo(() => {
    const parsed = customBudget ? Number(customBudget) : budget;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [budget, customBudget]);

  const ownContributionAmount = useMemo(
    () => Math.round((activeBudget * ownContributionPct) / 100),
    [activeBudget, ownContributionPct],
  );

  const estimatedLoanNeeded = useMemo(
    () => Math.max(0, activeBudget - ownContributionAmount),
    [activeBudget, ownContributionAmount],
  );

  const districtPresets = STATE_DISTRICT_PRESETS[stateName] || [];

  const handleResetForm = () => {
    stopVoiceListening();
    stopAudioGuide();
    setVoiceError('');
    setListeningSeconds(0);

    setUserQuery('');
    setBusinessStage('new');
    setCountry('India');
    setStateName('Karnataka');
    setDistrict('Davangere');
    setVillage('');
    setPincode('');
    setAreaType('rural');
    setBudget(80000);
    setCustomBudget('');
    setCategory('Women');
    setOwnContributionPct(5);
    setApplicantName('');
    setApplicantPhone('');
    setFormError('');
    try {
      window.sessionStorage.removeItem('graminartha_local_pii');
    } catch {
      // Ignore storage error
    }
  };

  const categories: { value: CategoryOption; label: string }[] = [
    { value: 'Women', label: t.catWomen },
    { value: 'SC/ST', label: t.catScSt },
    { value: 'OBC', label: t.catObc },
    { value: 'General', label: t.catGeneral },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (isAuthenticated && !hasAcceptedTerms) {
      setFormError(t.termsRequiredError);
      return;
    }

    const trimmedQuery = userQuery.trim();
    if (!trimmedQuery) {
      setFormError(t.ideaRequiredError);
      return;
    }

    if (pincode.trim() && pincode.trim().length !== 6) {
      setFormError(t.pincodeInvalidError);
      return;
    }

    if (!activeBudget || activeBudget < 10000) {
      setFormError(t.budgetInvalidError);
      return;
    }

    setIsSubmitting(true);

    // 1. Privacy-First: Store applicantName & applicantPhone strictly in sessionStorage, NEVER in API JSON
    const localPii: LocalApplicantPii = {
      name: applicantName.trim(),
      phone: applicantPhone.trim(),
    };
    try {
      window.sessionStorage.setItem('graminartha_local_pii', JSON.stringify(localPii));
    } catch {
      // Ignore storage quota / iframe restrictions; PII is also passed via navigation state
    }

    // 2. Strict 8-field AdvisorRequest payload (zero PII, zero extra fields)
    const cleanDistrict = district.trim() || 'Davangere';
    const requestPayload: AdvisorRequestPayload = {
      user_query: trimmedQuery,
      language,
      business_stage: businessStage,
      district: cleanDistrict,
      area_type: areaType,
      total_budget: activeBudget,
      own_contribution: ownContributionAmount,
      category,
    };

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'GraminArthaApp',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const dprEndpoint = `${API_BASE}/api/v1/generate-dpr`;
      const serializedBody = JSON.stringify(requestPayload);

      const postViaXhr = (): Promise<{
        ok: boolean;
        status: number;
        statusText: string;
        bodyText: string;
        redirectedOutsideOrigin: boolean;
      }> =>
        new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open('POST', dprEndpoint, true);
          xhr.withCredentials = true;
          xhr.timeout = 30000;
          Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
          xhr.onload = () => {
            const responseOrigin = xhr.responseURL ? new URL(xhr.responseURL, window.location.href).origin : window.location.origin;
            resolve({
              ok: xhr.status >= 200 && xhr.status < 300,
              status: xhr.status,
              statusText: xhr.statusText || '',
              bodyText: xhr.responseText || '',
              redirectedOutsideOrigin: responseOrigin !== window.location.origin,
            });
          };
          xhr.onerror = () => reject(new TypeError('Failed to reach report service (network error)'));
          xhr.ontimeout = () => reject(new DOMException('Request timed out', 'AbortError'));
          xhr.send(serializedBody);
        });

      const executeDprRequest = async (): Promise<Response> =>
        fetch(dprEndpoint, {
          method: 'POST',
          headers,
          credentials: 'include',
          redirect: 'manual',
          body: serializedBody,
          signal: controller.signal,
        });

      let response: Response | null = null;
      let xhrFallbackResult: {
        ok: boolean;
        status: number;
        statusText: string;
        bodyText: string;
        redirectedOutsideOrigin: boolean;
      } | null = null;

      let lastNetworkError: unknown = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const candidate = await executeDprRequest();
          if (candidate.type === 'opaqueredirect' || candidate.status === 0) {
            window.clearTimeout(timeoutId);
            setFormError(
              language === 'kn'
                ? 'ಪೂರ್ವವೀಕ್ಷಣೆ ಸೆಷನ್ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಪುಟವನ್ನು ರಿಫ್ರೆಶ್ ಮಾಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
                : language === 'hi'
                  ? 'प्रीव्यू सत्र समाप्त हो गया है या ब्राउज़र कुकी ब्लॉक है। कृपया पेज रीफ्रेश करें और फिर से प्रयास करें।'
                  : 'Your preview session expired or was redirected. Please refresh the page and submit again.'
            );
            setIsSubmitting(false);
            return;
          }
          if (
            (candidate.status === 502 || candidate.status === 503 || candidate.status === 504) &&
            attempt < 2
          ) {
            await new Promise((resolve) => window.setTimeout(resolve, 600 * (attempt + 1)));
            continue;
          }
          response = candidate;
          break;
        } catch (attemptErr) {
          if (attemptErr instanceof DOMException && attemptErr.name === 'AbortError') {
            throw attemptErr;
          }
          lastNetworkError = attemptErr;
          if (attempt < 2) {
            await new Promise((resolve) => window.setTimeout(resolve, 500 * (attempt + 1)));
          }
        }
      }

      if (!response) {
        // Fallback to XMLHttpRequest if fetch() was blocked/reset by iframe wrapper
        try {
          xhrFallbackResult = await postViaXhr();
        } catch (xhrErr) {
          throw lastNetworkError instanceof Error ? lastNetworkError : xhrErr;
        }
      }

      window.clearTimeout(timeoutId);

      if (xhrFallbackResult?.redirectedOutsideOrigin) {
        setFormError(
          language === 'kn'
            ? 'ಪೂರ್ವವೀಕ್ಷಣೆ ಸೆಷನ್ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಪುಟವನ್ನು ರಿಫ್ರೆಶ್ ಮಾಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
            : language === 'hi'
              ? 'प्रीव्यू सत्र समाप्त हो गया है। कृपया पेज रीफ्रेश करें और फिर से प्रयास करें।'
              : 'Your preview session expired or was redirected. Please refresh the page and submit again.'
        );
        setIsSubmitting(false);
        return;
      }

      const resOk = response ? response.ok : Boolean(xhrFallbackResult?.ok);
      const resStatus = response ? response.status : (xhrFallbackResult?.status ?? 500);
      const resStatusText = response ? response.statusText : (xhrFallbackResult?.statusText ?? '');
      const rawBodyText = response
        ? await response.text().catch(() => '')
        : (xhrFallbackResult?.bodyText ?? '');

      if (!resOk) {
        let serverDetail = '';
        if (rawBodyText) {
          try {
            const errJson = JSON.parse(rawBodyText) as {
              detail?: string | Array<{ msg?: string; loc?: string[] }>;
              error?: string;
              message?: string;
            };
            if (typeof errJson.detail === 'string') {
              serverDetail = errJson.detail;
            } else if (Array.isArray(errJson.detail) && errJson.detail.length > 0) {
              serverDetail = errJson.detail
                .map((d) => {
                  const field = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : '';
                  return field ? `${field}: ${d.msg || 'invalid'}` : d.msg || '';
                })
                .filter(Boolean)
                .join('; ');
            } else if (typeof errJson.error === 'string') {
              serverDetail = errJson.error;
            } else if (typeof errJson.message === 'string') {
              serverDetail = errJson.message;
            }
          } catch {
            serverDetail = `HTTP ${resStatus} ${resStatusText || 'Server error'}`.trim();
          }
        } else {
          serverDetail = `HTTP ${resStatus} ${resStatusText || 'Server error'}`.trim();
        }
        setFormError(getFriendlyApiError(language, resStatus, serverDetail));
        setIsSubmitting(false);
        return;
      }

      let data: DPRGenerateResponse;
      try {
        data = JSON.parse(rawBodyText) as DPRGenerateResponse;
      } catch {
        setFormError(
          getFriendlyApiError(
            language,
            resStatus,
            'Unexpected response format from report service. Please refresh and try again.'
          )
        );
        setIsSubmitting(false);
        return;
      }

      if (!data?.audit_seal?.audit_id || !data?.financial_analysis) {
        setFormError(getFriendlyApiError(language, 500, 'Incomplete DPR response payload.'));
        setIsSubmitting(false);
        return;
      }

      try {
        window.sessionStorage.setItem('graminartha_report_data', JSON.stringify(data));
      } catch {
        // Ignore storage quota / iframe restrictions; ReportPage receives full report via router state
      }
      setIsSubmitting(false);
      const targetPath = `/report/${encodeURIComponent(data.audit_seal.audit_id)}`;
      try {
        navigate(targetPath, {
          state: { generatedReport: data, localPii },
        });
      } catch {
        navigate(targetPath);
      }
    } catch (err) {
      window.clearTimeout(timeoutId);
      console.error('[DPR submit error]:', err);
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      const rawErrMsg = err instanceof Error ? err.message.trim() : '';
      const helpfulMsg =
        !isTimeout && /failed to fetch/i.test(rawErrMsg)
          ? 'Connection to report server was interrupted. Please refresh the page once and try again.'
          : rawErrMsg;
      setFormError(getFriendlyApiError(language, undefined, helpfulMsg || undefined, isTimeout));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-65px)] bg-[#fdfdfd] text-[#141414]">
      {isAuthenticated && !hasAcceptedTerms && <TermsConsentGate />}
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {historySummary.total > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#627e4a]/30 bg-[#627e4a]/8 px-4 py-2.5 text-xs font-medium text-[#2b3c20]">
            <div className="flex flex-wrap items-center gap-2">
              <History className="h-4 w-4 shrink-0 text-[#4d6839]" aria-hidden="true" />
              <span>
                <strong className="font-mono-nums">{historySummary.total}</strong> PDF reports
                generated so far
                {historySummary.latestBusiness
                  ? ` · Latest: ${historySummary.latestBusiness} (${historySummary.latestAuditId})`
                  : ''}
              </span>
            </div>
            <Link
              to="/history"
              className="font-semibold text-[#4d6839] underline hover:text-[#141414]"
            >
              {t.historyViewAllBtn} →
            </Link>
          </div>
        )}

        {/* Top Sky-to-Meadow Framed Header matching Overview Color Grading */}
        <div className="relative overflow-hidden rounded-[24px] border border-slate-200/70 bg-gradient-to-b from-[#96c1dc] via-[#c1deee] to-[#dcecf5] p-6 sm:p-8">
          <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
            <svg
              viewBox="0 0 1200 220"
              preserveAspectRatio="none"
              className="absolute bottom-0 left-0 h-28 w-full"
            >
              <path
                d="M0,130 C260,80 540,160 880,105 C1040,80 1130,98 1200,115 L1200,220 L0,220 Z"
                fill="#88a66e"
                fillOpacity="0.45"
              />
              <path
                d="M0,165 C340,125 720,195 1200,145 L1200,220 L0,220 Z"
                fill="#627e4a"
                fillOpacity="0.55"
              />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col gap-4 rounded-[18px] border border-white/85 bg-white/85 p-5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <h1 className="font-editorial text-2xl font-normal tracking-[-0.02em] text-[#111] sm:text-4xl text-balance">
                {t.advisorTitle}
              </h1>
              <p className="mt-1.5 text-sm text-slate-700 sm:text-base">{t.advisorSubtitle}</p>
            </div>

            {ttsSupported && (
              <button
                type="button"
                onClick={toggleAudioGuide}
                aria-pressed={isSpeakingGuide}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] ${
                  isSpeakingGuide
                    ? 'border-[#627e4a] bg-[#627e4a] text-white hover:bg-[#4d6839]'
                    : 'border-slate-200 bg-white text-[#151515] hover:border-[#627e4a] hover:bg-[#f4f5f5]'
                }`}
              >
                {isSpeakingGuide ? (
                  <>
                    <Square className="h-4 w-4 fill-current shrink-0" aria-hidden="true" />
                    <span>{t.stopGuideBtn}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 shrink-0 text-[#627e4a]" aria-hidden="true" />
                    <span>{t.listenGuideBtn}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Card 1 — Vernacular Business Idea & Voice Intake */}
          <section className="rounded-[24px] border border-slate-200/80 bg-[#fafafa] p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label
                htmlFor="business-idea-input"
                className="font-display text-base font-bold text-[#141414]"
              >
                {t.ideaLabel}
              </label>

              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={!speechSupported}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-[9px] border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] disabled:cursor-not-allowed disabled:opacity-50 ${
                  isListening
                    ? 'border-red-600 bg-red-600 text-white hover:bg-red-700 animate-pulse'
                    : 'border-[#627e4a] bg-white text-[#4d6839] hover:bg-[#627e4a] hover:text-white'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.voiceStopBtn}</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.voiceStartBtn}</span>
                  </>
                )}
              </button>
            </div>

            {isListening && (
              <div
                role="status"
                aria-live="polite"
                className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800"
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600 animate-ping" aria-hidden="true" />
                  <span>{t.voiceListeningText}</span>
                </div>
                <span className="font-mono-nums text-[11px] text-red-700">
                  {formatDuration(listeningSeconds)} / {formatDuration(MAX_LISTENING_SECONDS)}
                </span>
              </div>
            )}

            {voiceError && (
              <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                {voiceError}
              </p>
            )}

            {!speechSupported && (
              <p className="mt-2 text-xs text-amber-700">{t.voiceUnsupported}</p>
            )}

            <textarea
              id="business-idea-input"
              rows={4}
              value={userQuery}
              onChange={(e) => {
                setUserQuery(e.target.value);
                if (!isListening) {
                  committedTranscriptRef.current = e.target.value.trim();
                }
                if (formError) setFormError('');
              }}
              placeholder={t.ideaPlaceholder}
              className="mt-3 w-full rounded-[12px] border border-slate-200 bg-white px-4 py-3 text-base text-[#141414] placeholder:text-slate-400 focus:border-[#627e4a] focus:outline-none focus:ring-2 focus:ring-[#627e4a]/20"
            />

            {/* Quick-tap Example Ideas (auto-fills idea + recommended budget) */}
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-500">{t.quickIdeasLabel}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUICK_IDEAS[language].map((item) => {
                  const isSelected = userQuery.trim() === item.text;
                  return (
                    <button
                      key={item.text}
                      type="button"
                      onClick={() => handleQuickIdeaSelect(item)}
                      className={`min-h-[38px] rounded-[9px] border px-3 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#627e4a] bg-[#627e4a]/10 text-[#4d6839] font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#627e4a]/50 hover:bg-[#627e4a]/5 hover:text-[#4d6839]'
                      }`}
                    >
                      {item.text}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Card 2 — Business Stage, Ordered Address & Financial Structuring */}
          <section className="rounded-[24px] border border-slate-200/80 bg-white p-5 sm:p-7 space-y-6">
            {/* Business Stage Toggle */}
            <div>
              <p className="font-display text-sm font-bold text-[#141414]">{t.businessStageLabel}</p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setBusinessStage('new')}
                  aria-pressed={businessStage === 'new'}
                  className={`min-h-[44px] rounded-[9px] border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] ${
                    businessStage === 'new'
                      ? 'border-[#627e4a] bg-[#627e4a] text-white'
                      : 'border-slate-200 bg-[#fafafa] text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  {t.stageNewBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setBusinessStage('existing')}
                  aria-pressed={businessStage === 'existing'}
                  className={`min-h-[44px] rounded-[9px] border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] ${
                    businessStage === 'existing'
                      ? 'border-[#627e4a] bg-[#627e4a] text-white'
                      : 'border-slate-200 bg-[#fafafa] text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  {t.stageExistingBtn}
                </button>
              </div>
            </div>

            {/* Ordered User Address: 1. Country -> 2. State -> 3. District -> 4. Village & Pincode */}
            <div className="border-t border-slate-100 pt-5 space-y-4">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#627e4a] shrink-0" aria-hidden="true" />
                <p className="font-display text-sm font-bold text-[#141414]">
                  {t.addressSectionLabel}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="address-country" className="block text-xs font-semibold text-slate-700">
                    {t.countryLabel}
                  </label>
                  <select
                    id="address-country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 py-2 text-sm font-medium text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#627e4a]/20"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="address-state" className="block text-xs font-semibold text-slate-700">
                    {t.stateLabel}
                  </label>
                  <select
                    id="address-state"
                    value={stateName}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 py-2 text-sm font-medium text-[#141414] focus:border-[#627e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#627e4a]/20"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="address-district" className="block text-xs font-semibold text-slate-700">
                  {t.districtInputLabel}
                </label>

                {districtPresets.length > 0 && (
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {districtPresets.map((item) => {
                      const active = district.trim().toLowerCase() === item.toLowerCase();
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setDistrict(item)}
                          aria-pressed={active}
                          className={`min-h-[40px] rounded-[9px] border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] ${
                            active
                              ? 'border-[#627e4a] bg-[#627e4a] text-white'
                              : 'border-slate-200 bg-[#fafafa] text-slate-700 hover:border-slate-300 hover:bg-white'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                )}

                <input
                  id="address-district"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder={t.districtPlaceholder}
                  className="mt-2 min-h-[44px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 py-2 text-sm text-[#141414] placeholder:text-slate-400 focus:border-[#627e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#627e4a]/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="address-village" className="block text-xs font-semibold text-slate-700">
                    {t.villageLabel}
                  </label>
                  <input
                    id="address-village"
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder={t.villagePlaceholder}
                    className="mt-1.5 min-h-[44px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 py-2 text-sm text-[#141414] placeholder:text-slate-400 focus:border-[#627e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#627e4a]/20"
                  />
                </div>

                <div>
                  <label htmlFor="address-pincode" className="block text-xs font-semibold text-slate-700">
                    {t.pincodeLabel}
                  </label>
                  <input
                    id="address-pincode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => handlePincodeChange(e.target.value)}
                    placeholder={t.pincodePlaceholder}
                    className="font-mono-nums mt-1.5 min-h-[44px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 py-2 text-sm text-[#141414] placeholder:font-sans placeholder:text-slate-400 focus:border-[#627e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#627e4a]/20"
                  />
                </div>
              </div>

              <div className="pt-1">
                <p className="font-display text-sm font-bold text-[#141414]">{t.areaTypeLabel}</p>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setAreaType('rural')}
                    aria-pressed={areaType === 'rural'}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] ${
                      areaType === 'rural'
                        ? 'border-[#627e4a] bg-[#627e4a] text-white'
                        : 'border-slate-200 bg-[#fafafa] text-slate-700 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <Trees className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.areaRuralBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAreaType('urban')}
                    aria-pressed={areaType === 'urban'}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] ${
                      areaType === 'urban'
                        ? 'border-[#627e4a] bg-[#627e4a] text-white'
                        : 'border-slate-200 bg-[#fafafa] text-slate-700 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t.areaUrbanBtn}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Starting Budget */}
            <div className="border-t border-slate-100 pt-5">
              <p className="font-display text-sm font-bold text-[#141414]">{t.budgetLabel}</p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                {PRESET_BUDGETS.map((amt) => {
                  const active = !customBudget && budget === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handlePresetBudgetSelect(amt)}
                      aria-pressed={active}
                      className={`font-mono-nums min-h-[44px] rounded-[9px] border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] ${
                        active
                          ? 'border-[#627e4a] bg-[#627e4a] text-white'
                          : 'border-slate-200 bg-[#fafafa] text-slate-800 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      ₹{amt.toLocaleString('en-IN')}
                    </button>
                  );
                })}

                <div>
                  <label htmlFor="custom-budget" className="sr-only">
                    {t.customBudgetLabel}
                  </label>
                  <input
                    id="custom-budget"
                    type="text"
                    inputMode="numeric"
                    value={customBudget}
                    onChange={(e) => handleCustomBudgetChange(e.target.value)}
                    placeholder={t.customBudgetPlaceholder}
                    className="font-mono-nums min-h-[44px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 py-2 text-sm text-[#141414] placeholder:font-sans placeholder:text-slate-400 focus:border-[#627e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#627e4a]/20"
                  />
                </div>
              </div>
            </div>

            {/* Own Contribution Slider */}
            <div className="border-t border-slate-100 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="own-contribution-slider"
                  className="font-display text-sm font-bold text-[#141414]"
                >
                  {t.ownContributionLabel}
                </label>
                <span className="font-mono-nums text-sm font-bold text-[#4d6839]">
                  {ownContributionPct}%
                </span>
              </div>

              <input
                id="own-contribution-slider"
                type="range"
                min={0}
                max={30}
                step={1}
                value={ownContributionPct}
                onChange={(e) => setOwnContributionPct(Number(e.target.value))}
                className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#627e4a]"
              />

              <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-500 font-mono-nums">
                <span>0%</span>
                <span>10%</span>
                <span>20%</span>
                <span>30%</span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#627e4a]/25 bg-[#627e4a]/8 px-4 py-2.5 text-xs sm:text-sm">
                <span className="font-semibold text-slate-800">
                  {t.ownCashLabel}:{' '}
                  <strong className="font-mono-nums text-[#4d6839]">
                    ₹{ownContributionAmount.toLocaleString('en-IN')}
                  </strong>
                </span>
                <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
                  |
                </span>
                <span className="font-semibold text-slate-800">
                  {t.loanNeededLabel}:{' '}
                  <strong className="font-mono-nums text-[#141414]">
                    ₹{estimatedLoanNeeded.toLocaleString('en-IN')}
                  </strong>
                </span>
              </div>
            </div>

            {/* Applicant Category Chips */}
            <div className="border-t border-slate-100 pt-5">
              <p className="font-display text-sm font-bold text-[#141414]">{t.categoryLabel}</p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {categories.map((cat) => {
                  const active = category === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => handleCategorySelect(cat.value)}
                      aria-pressed={active}
                      className={`min-h-[44px] rounded-[9px] border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a] ${
                        active
                          ? 'border-[#627e4a] bg-[#627e4a] text-white'
                          : 'border-slate-200 bg-[#fafafa] text-slate-700 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Card 3 — Device-Only Privacy Identity Block */}
          <section className="rounded-[24px] border border-slate-200/80 bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#141414]">{t.piiTitle}</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#627e4a]/25 bg-[#627e4a]/10 px-3 py-1 text-xs font-semibold text-[#4d6839]">
                <Lock className="h-3.5 w-3.5 text-[#627e4a]" aria-hidden="true" />
                {t.piiPrivacyBadge}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{t.piiPrivacyDesc}</p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="applicant-name" className="block text-sm font-medium text-slate-700">
                  {t.applicantNameLabel}
                </label>
                <input
                  id="applicant-name"
                  type="text"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder={t.applicantNamePlaceholder}
                  className="mt-1.5 min-h-[44px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 py-2 text-sm text-[#141414] placeholder:text-slate-400 focus:border-[#627e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#627e4a]/20"
                />
              </div>

              <div>
                <label htmlFor="applicant-phone" className="block text-sm font-medium text-slate-700">
                  {t.applicantPhoneLabel}
                </label>
                <input
                  id="applicant-phone"
                  type="tel"
                  inputMode="tel"
                  value={applicantPhone}
                  onChange={(e) => setApplicantPhone(e.target.value)}
                  placeholder={t.applicantPhonePlaceholder}
                  className="font-mono-nums mt-1.5 min-h-[44px] w-full rounded-[9px] border border-slate-200 bg-[#fafafa] px-3.5 py-2 text-sm text-[#141414] placeholder:font-sans placeholder:text-slate-400 focus:border-[#627e4a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#627e4a]/20"
                />
              </div>
            </div>
          </section>

          {isSubmitting && (
            <section
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="rounded-[18px] border border-[#627e4a]/35 bg-[#627e4a]/8 p-5"
            >
              <div className="flex items-center gap-2.5 text-sm font-bold text-[#4d6839]">
                <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                <span>{t.generatingBtn}</span>
              </div>
              <ol className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                {PROGRESS_STEPS[language].map((label, idx) => {
                  const isDone = idx < activeStepIndex;
                  const isCurrent = idx === activeStepIndex;
                  return (
                    <li
                      key={label}
                      className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-xs font-semibold transition-colors ${
                        isDone
                          ? 'border-[#627e4a] bg-[#627e4a] text-white'
                          : isCurrent
                            ? 'border-[#627e4a] bg-white text-[#4d6839]'
                            : 'border-slate-200 bg-white/70 text-slate-400'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : isCurrent ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="h-3.5 w-3.5 rounded-full border border-current shrink-0" aria-hidden="true" />
                      )}
                      <span>{label}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* Bottom Action Bar matching Overview CTA aesthetics */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleResetForm}
              disabled={isSubmitting}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-[#fafafa] hover:text-[#141414] cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.resetFormBtn}</span>
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[9px] bg-[#1e1e1e] px-7 py-3.5 text-base font-medium text-white transition-colors hover:bg-[#4d6839] sm:w-auto cursor-pointer disabled:cursor-wait disabled:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#627e4a]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  <span>{t.generatingBtn}</span>
                </>
              ) : (
                <>
                  <span>{t.generateBtn}</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
