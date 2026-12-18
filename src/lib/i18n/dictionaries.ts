import type { Locale } from '@/lib/domain/types';

export interface Dictionary {
  appName: string;
  tagline: string;
  langName: string;
  common: {
    back: string;
    next: string;
    confirm: string;
    change: string;
    save: string;
    cancel: string;
    retry: string;
    listenScreen: string;
    liteMode: string;
    fullMode: string;
    loading: string;
    talkToSupport: string;
    stepOf: string;
  };
  landing: {
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    ctaWorker: string;
    ctaHirer: string;
    ctaHelper: string;
    howItWorksTitle: string;
    workerStepTitle: string;
    workerStepDesc: string;
    hirerStepTitle: string;
    hirerStepDesc: string;
    trustNote: string;
  };
  auth: {
    title: string;
    phoneLabel: string;
    phonePlaceholder: string;
    sendOtpSms: string;
    sendOtpVoice: string;
    otpLabel: string;
    verifyOtp: string;
    roleWorker: string;
    roleHirer: string;
    roleHelper: string;
    roleAdmin: string;
    resendIn: string;
  };
  worker: {
    navJobs: string;
    navProfile: string;
    navHelp: string;
    availableToday: string;
    availableYes: string;
    availableNo: string;
    jobsNearYou: string;
    expressInterest: string;
    interestedSent: string;
    voiceOnboardTitle: string;
    voiceStartTap: string;
    voiceStopTap: string;
    micDeniedTitle: string;
    micDeniedBody: string;
    useManualEntry: string;
    confirmTitle: string;
    looksRight: string;
    needsChange: string;
    consentVoice: string;
    consentContact: string;
    consentNotifications: string;
    profileDone: string;
    shareCard: string;
    helperBadge: string;
    noJobsYet: string;
  };
  hirer: {
    navHome: string;
    navPostJob: string;
    navMyJobs: string;
    navCredits: string;
    postJobTitle: string;
    shortlistTitle: string;
    compareToggle: string;
    lockedContact: string;
    unlockContact: string;
    unlockStep1: string;
    unlockStep2: string;
    unlockStep3: string;
    creditsBalance: string;
    buyCredits: string;
    problemButton: string;
    noMatchesTitle: string;
    widenRadius: string;
    notifyWhenJoin: string;
    repeatHire: string;
    saveWorker: string;
    savedWorker: string;
    didYouHire: string;
  };
  admin: {
    title: string;
    overview: string;
    workers: string;
    jobs: string;
    reversals: string;
    analytics: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  hi: {
    appName: 'KARMEY',
    tagline: 'हुनर को पहचान, काम को आसान रास्ता',
    langName: 'हिन्दी',
    common: {
      back: 'पीछे',
      next: 'आगे',
      confirm: 'पक्का करें',
      change: 'बदलें',
      save: 'सेव करें',
      cancel: 'रद्द करें',
      retry: 'फिर कोशिश करें',
      listenScreen: 'स्क्रीन सुनें',
      liteMode: 'लाइट मोड',
      fullMode: 'फुल मोड',
      loading: 'लोड हो रहा है...',
      talkToSupport: 'मदद से बात करें',
      stepOf: 'कदम {step} / {total}',
    },
    landing: {
      heroBadge: 'मुंबई पायलट • इलेक्ट्रीशियन और प्लंबर',
      heroTitle: 'अपनी आवाज़ से प्रोफ़ाइल बनाएं, पास का काम पाएं।',
      heroSubtitle:
        'कारीगरों के लिए टाइपिंग की ज़रूरत नहीं — बोलें और प्रोफ़ाइल बनाएं। ग्राहकों को साफ-साफ कारण के साथ सही कारीगर मिलते हैं।',
      ctaWorker: 'मैं कारीगर हूँ (मुफ़्त)',
      ctaHirer: 'मुझे कारीगर चाहिए',
      ctaHelper: 'सहायक / वालंटियर मोड',
      howItWorksTitle: 'KARMEY कैसे काम करता है',
      workerStepTitle: '1. बोलकर अपनी जानकारी बताएं',
      workerStepDesc: 'अपना काम, अनुभव और इलाका हिन्दी या मराठी में बोलें — बाकी काम ऐप खुद तैयार करेगा।',
      hirerStepTitle: '2. साफ मिलान और सीधा संपर्क',
      hirerStepDesc: 'कौशल, दूरी और उपलब्धता के आधार पर सूची देखें और क्रेडिट से नंबर खोलें।',
      trustNote: 'कारीगरों के लिए बिल्कुल मुफ़्त। आधार फोटो या कच्ची आवाज़ सेव नहीं होती।',
    },
    auth: {
      title: 'मोबाइल नंबर से लॉगिन करें',
      phoneLabel: '10 अंकों का मोबाइल नंबर',
      phonePlaceholder: '98200 11101',
      sendOtpSms: 'SMS से कोड भेजें',
      sendOtpVoice: 'कॉल पर कोड सुनें',
      otpLabel: '6 अंकों का OTP कोड डालें',
      verifyOtp: 'कोड पक्का करें',
      roleWorker: 'कारीगर',
      roleHirer: 'ग्राहक / काम देने वाले',
      roleHelper: 'सहायक (Helper)',
      roleAdmin: 'एडमिन',
      resendIn: '{sec} सेकंड में फिर भेजें',
    },
    worker: {
      navJobs: 'काम',
      navProfile: 'मेरी प्रोफ़ाइल',
      navHelp: 'मदद',
      availableToday: 'क्या आप आज काम के लिए तैयार हैं?',
      availableYes: 'हाँ, आज उपलब्ध हूँ',
      availableNo: 'आज व्यस्त हूँ',
      jobsNearYou: 'आपके पास के काम',
      expressInterest: 'मुझे यह काम चाहिए',
      interestedSent: 'आपकी रुचि भेज दी गई',
      voiceOnboardTitle: 'अपनी आवाज़ में बताएं',
      voiceStartTap: 'बोलने के लिए दबाएं (45 सेकंड)',
      voiceStopTap: 'बोलना पूरा हुआ — रोकें',
      micDeniedTitle: 'माइक की अनुमति बंद है',
      micDeniedBody: 'कोई बात नहीं! आप नीचे बटन दबाकर अपना काम और इलाका चुन सकते हैं।',
      useManualEntry: 'बटन से चुनें',
      confirmTitle: 'अपनी जानकारी जाँचें',
      looksRight: 'सही है',
      needsChange: 'बदलें',
      consentVoice: 'मैं अपनी आवाज़ से प्रोफ़ाइल बनाने की सहमति देता हूँ (ऑडियो सेव नहीं होगा)।',
      consentContact: 'मैं ग्राहकों को संपर्क अनलॉक करने पर मेरा नंबर देखने की अनुमति देता हूँ।',
      consentNotifications: 'मुझे पास के नए काम और कॉल की सूचना WhatsApp/SMS पर भेजें।',
      profileDone: 'बढ़िया! आपकी प्रोफ़ाइल चालू हो गई है।',
      shareCard: 'मेरा कर्मकार्ड (QR) शेयर करें',
      helperBadge: 'सहायक द्वारा तैयार — OTP से पक्का करें',
      noJobsYet: 'अभी इस इलाके में नया काम नहीं है। उपलब्धता चालू रखें!',
    },
    hirer: {
      navHome: 'होम',
      navPostJob: 'काम डालें',
      navMyJobs: 'मेरे काम',
      navCredits: 'क्रेडिट्स',
      postJobTitle: 'नया काम पोस्ट करें',
      shortlistTitle: 'सही कारीगरों की सूची',
      compareToggle: 'तुलना करें',
      lockedContact: 'नंबर सुरक्षित (अनलॉक करें)',
      unlockContact: 'नंबर खोलें (1 क्रेडिट)',
      unlockStep1: 'जाँचें और आगे बढ़ें',
      unlockStep2: 'क्रेडिट उपयोग करें या UPI से भरें',
      unlockStep3: 'सीधे कॉल या WhatsApp करें',
      creditsBalance: 'आपके क्रेडिट्स',
      buyCredits: 'UPI से क्रेडिट खरीदें',
      problemButton: 'इस नंबर में समस्या है? (24 घंटे)',
      noMatchesTitle: 'इस इलाके में अभी कोई कारीगर नहीं मिला',
      widenRadius: 'दूरी बढ़ाकर खोजें',
      notifyWhenJoin: 'नया कारीगर जुड़ने पर बताएं',
      repeatHire: 'फिर से बुक करें',
      saveWorker: 'सेव करें',
      savedWorker: 'सेव किया गया',
      didYouHire: 'क्या आपने किसी को काम पर रखा?',
    },
    admin: {
      title: 'Karmey Ops Admin',
      overview: 'Overview',
      workers: 'Workers & Review',
      jobs: 'Jobs & Cold Start',
      reversals: 'Reversals & Reports',
      analytics: 'Funnel & AI Cost',
    },
  },
  mr: {
    appName: 'KARMEY',
    tagline: 'कौशल्याला ओळख, कामाला सोपा मार्ग',
    langName: 'मराठी',
    common: {
      back: 'मागे',
      next: 'पुढे',
      confirm: 'नक्की करा',
      change: 'बदला',
      save: 'जतन करा',
      cancel: 'रद्द करा',
      retry: 'पुन्हा प्रयत्न करा',
      listenScreen: 'स्क्रीन ऐका',
      liteMode: 'लाइट मोड',
      fullMode: 'फुल मोड',
      loading: 'लोड होत आहे...',
      talkToSupport: 'मदतीसाठी बोला',
      stepOf: 'पायरी {step} / {total}',
    },
    landing: {
      heroBadge: 'मुंबई पायलट • इलेक्ट्रिशियन आणि प्लंबर',
      heroTitle: 'तुमच्या आवाजातून प्रोफाइल बनवा, जवळचे काम मिळवा.',
      heroSubtitle:
        'कामगारांसाठी टायपिंगची गरज नाही — फक्त बोला आणि प्रोफाइल तयार करा. ग्राहकांना स्पष्ट कारणासह योग्य कारागीर दिसतात.',
      ctaWorker: 'मी कामगार आहे (मोफत)',
      ctaHirer: 'मला कामगार हवा आहे',
      ctaHelper: 'मदतनीस / स्वयंसेवक मोड',
      howItWorksTitle: 'KARMEY कसे काम करते',
      workerStepTitle: '१. बोलून तुमची माहिती सांगा',
      workerStepDesc: 'तुमचे काम, अनुभव आणि परिसर मराठी किंवा हिंदीत बोला — प्रोफाइल आपोआप तयार होईल.',
      hirerStepTitle: '२. पारदर्शक निवड आणि थेट संपर्क',
      hirerStepDesc: 'कौशल्य, अंतर आणि उपलब्धता पाहून क्रेडिटने थेट नंबर उघडा.',
      trustNote: 'कामगारांसाठी पूर्णपणे मोफत. आधार फोटो किंवा मूळ आवाज जतन केला जात नाही.',
    },
    auth: {
      title: 'मोबाईल नंबरने लॉगिन करा',
      phoneLabel: '१० अंकी मोबाईल नंबर',
      phonePlaceholder: '98200 11101',
      sendOtpSms: 'SMS ने कोड पाठवा',
      sendOtpVoice: 'कॉलवर कोड ऐका',
      otpLabel: '६ अंकी OTP कोड टाका',
      verifyOtp: 'कोड तपासा',
      roleWorker: 'कामगार',
      roleHirer: 'ग्राहक / काम देणारे',
      roleHelper: 'मदतनीस (Helper)',
      roleAdmin: 'अ‍ॅडमिन',
      resendIn: '{sec} सेकंदांत पुन्हा पाठवा',
    },
    worker: {
      navJobs: 'कामे',
      navProfile: 'माझी प्रोफाइल',
      navHelp: 'मदत',
      availableToday: 'तुम्ही आज कामासाठी उपलब्ध आहात का?',
      availableYes: 'हो, आज उपलब्ध आहे',
      availableNo: 'आज व्यस्त आहे',
      jobsNearYou: 'जवळची कामे',
      expressInterest: 'मला हे काम करायचे आहे',
      interestedSent: 'तुमची पसंती पाठवली आहे',
      voiceOnboardTitle: 'तुमच्या आवाजात सांगा',
      voiceStartTap: 'बोलण्यासाठी दाबा (४५ सेकंद)',
      voiceStopTap: 'बोलणे पूर्ण — थांबवा',
      micDeniedTitle: 'माइक परवानगी बंद आहे',
      micDeniedBody: 'हरकत नाही! खालील बटणावरून तुमचे काम आणि परिसर निवडा.',
      useManualEntry: 'बटणाने निवडा',
      confirmTitle: 'माहिती तपासा',
      looksRight: 'बरोबर आहे',
      needsChange: 'बदला',
      consentVoice: 'आवाजातून प्रोफाइल बनवण्यास माझी संमती आहे (ऑडिओ जतन होणार नाही).',
      consentContact: 'संपर्क अनलॉक केल्यावर ग्राहकांना माझा नंबर पाहण्यास संमती आहे.',
      consentNotifications: 'जवळच्या कामाची आणि कॉलची माहिती WhatsApp/SMS वर पाठवा.',
      profileDone: 'छान! तुमची प्रोफाइल आता सुरू झाली आहे.',
      shareCard: 'माझे कर्मे कार्ड (QR) शेअर करा',
      helperBadge: 'मदतनीसाने तयार केले — OTP ने नक्की करा',
      noJobsYet: 'सध्या या परिसरात नवीन काम नाही. उपलब्धता सुरू ठेवा!',
    },
    hirer: {
      navHome: 'होम',
      navPostJob: 'काम टाका',
      navMyJobs: 'माझी कामे',
      navCredits: 'क्रेडिट्स',
      postJobTitle: 'नवीन काम पोस्ट करा',
      shortlistTitle: 'योग्य कामगारांची यादी',
      compareToggle: 'तुलना करा',
      lockedContact: 'नंबर सुरक्षित (अनलॉक करा)',
      unlockContact: 'नंबर उघडा (१ क्रेडिट)',
      unlockStep1: 'तपासा आणि पुढे जा',
      unlockStep2: 'क्रेडिट वापरा किंवा UPI ने भरा',
      unlockStep3: 'थेट कॉल किंवा WhatsApp करा',
      creditsBalance: 'तुमचे क्रेडिट्स',
      buyCredits: 'UPI ने क्रेडिट घ्या',
      problemButton: 'या नंबरमध्ये समस्या आहे? (२४ तास)',
      noMatchesTitle: 'या परिसरात सध्या कामगार सापडले नाहीत',
      widenRadius: 'अंतर वाढवून शोधा',
      notifyWhenJoin: 'नवीन कामगार आल्यावर कळवा',
      repeatHire: 'पुन्हा बुक करा',
      saveWorker: 'जतन करा',
      savedWorker: 'जतन केले',
      didYouHire: 'तुम्ही कोणाला कामावर घेतले का?',
    },
    admin: {
      title: 'Karmey Ops Admin',
      overview: 'Overview',
      workers: 'Workers & Review',
      jobs: 'Jobs & Cold Start',
      reversals: 'Reversals & Reports',
      analytics: 'Funnel & AI Cost',
    },
  },
  en: {
    appName: 'KARMEY',
    tagline: 'Trusted work discovery for skilled trades',
    langName: 'English',
    common: {
      back: 'Back',
      next: 'Next',
      confirm: 'Confirm',
      change: 'Change',
      save: 'Save',
      cancel: 'Cancel',
      retry: 'Try again',
      listenScreen: 'Listen to screen',
      liteMode: 'Lite mode',
      fullMode: 'Full mode',
      loading: 'Loading...',
      talkToSupport: 'Talk to support',
      stepOf: 'Step {step} of {total}',
    },
    landing: {
      heroBadge: 'Mumbai Pilot • Electricians & Plumbers',
      heroTitle: 'Voice-first work identity for India’s skilled workforce.',
      heroSubtitle:
        'Workers record a short voice note in Hindi or Marathi to build an editable profile. Hirers get transparent, rule-matched shortlists and unlock verified contacts cleanly.',
      ctaWorker: 'I am a Worker (Free)',
      ctaHirer: 'I need a Worker',
      ctaHelper: 'Helper / Volunteer Mode',
      howItWorksTitle: 'How KARMEY works',
      workerStepTitle: '1. Speak your skills, confirm with taps',
      workerStepDesc: 'No typing needed. Voice turns into icon cards that you approve or edit.',
      hirerStepTitle: '2. Transparent rules, prepaid contact unlock',
      hirerStepDesc: 'See why every worker matches on skills, distance, and availability before unlocking.',
      trustNote: 'Always free for workers. Raw audio is deleted after transcription and Aadhaar images are never stored.',
    },
    auth: {
      title: 'Sign in with mobile OTP',
      phoneLabel: '10-digit Indian mobile number',
      phonePlaceholder: '98200 11101',
      sendOtpSms: 'Send OTP via SMS',
      sendOtpVoice: 'Voice Call OTP',
      otpLabel: 'Enter 6-digit OTP',
      verifyOtp: 'Verify & Continue',
      roleWorker: 'Worker',
      roleHirer: 'Hirer',
      roleHelper: 'Helper',
      roleAdmin: 'Admin',
      resendIn: 'Resend in {sec}s',
    },
    worker: {
      navJobs: 'Kaam / Jobs',
      navProfile: 'Meri Profile',
      navHelp: 'Madad / Help',
      availableToday: 'Available for work today?',
      availableYes: 'Yes, Available Today',
      availableNo: 'Not Available Today',
      jobsNearYou: 'Matching jobs near you',
      expressInterest: 'I am interested',
      interestedSent: 'Interest sent',
      voiceOnboardTitle: 'Tell us about your work',
      voiceStartTap: 'Tap to Speak (45s max)',
      voiceStopTap: 'Done Speaking — Stop',
      micDeniedTitle: 'Microphone permission blocked',
      micDeniedBody: 'No problem! Use the large icon buttons below to pick your trade, area, and rate.',
      useManualEntry: 'Choose with Buttons',
      confirmTitle: 'Check your details',
      looksRight: 'Correct',
      needsChange: 'Change',
      consentVoice: 'I consent to voice processing to draft my profile (raw audio is not stored).',
      consentContact: 'I consent to hirers seeing my phone number when they unlock my contact.',
      consentNotifications: 'Send me nearby job alerts & unlock notifications on WhatsApp/SMS.',
      profileDone: 'Done! Your Karmey profile is now active.',
      shareCard: 'Share My Karmey Card (QR)',
      helperBadge: 'Created by Helper — confirm with your OTP',
      noJobsYet: 'No matching jobs in your area yet. Keep availability on!',
    },
    hirer: {
      navHome: 'Home',
      navPostJob: 'Post a Job',
      navMyJobs: 'My Jobs',
      navCredits: 'Credits',
      postJobTitle: 'Post a New Job',
      shortlistTitle: 'Matched Worker Shortlist',
      compareToggle: 'Compare',
      lockedContact: 'Contact locked — unlock to call',
      unlockContact: 'Unlock Contact (1 credit)',
      unlockStep1: 'Confirm worker details',
      unlockStep2: 'Use credit or pay via UPI',
      unlockStep3: 'Call or WhatsApp directly',
      creditsBalance: 'Credit Balance',
      buyCredits: 'Buy Credits with UPI',
      problemButton: 'Problem with this contact? (24h)',
      noMatchesTitle: 'No workers matched in this radius yet',
      widenRadius: 'Widen Search Radius',
      notifyWhenJoin: 'Notify me when workers join',
      repeatHire: 'Repeat Hire',
      saveWorker: 'Save',
      savedWorker: 'Saved',
      didYouHire: 'Did you hire someone?',
    },
    admin: {
      title: 'Karmey Ops Admin',
      overview: 'Overview',
      workers: 'Workers & Review',
      jobs: 'Jobs & Cold Start',
      reversals: 'Reversals & Reports',
      analytics: 'Funnel & AI Cost',
    },
  },
};

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}
