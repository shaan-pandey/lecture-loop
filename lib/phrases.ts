// Spoken + on-screen replies for the top languages. Other languages fall back to English.
// Hindi is written in Hinglish (Roman) style, the way students actually text and talk.

export interface Phrases {
  langSet: string;
  whichSubject: string;
  started: (subject: string) => string;
  notUnderstood: string;
  didYouMean: (heard: string, guess: string) => string;
  pickBelow: string;
  correct: string;
  wrong: (answer: string) => string;
  score: (got: number, total: number) => string;
  notFromClass: string;
  quizIntro: string;
  keyMissing: string;
}

const hi: Phrases = {
  langSet: "Theek hai, main aapse Hindi mein baat karunga.",
  whichSubject: "Kaunsa subject? Jaise, Physics.",
  started: (s) => `${s} notes shuru ho gaye.`,
  notUnderstood: "Maaf kijiye, samajh nahi aaya. Phir se boliye.",
  didYouMean: (h, g) => `Maine suna: "${h}". Kya aapka matlab tha: ${g}?`,
  pickBelow: "Neeche se chuniye.",
  correct: "Sahi jawab!",
  wrong: (a) => `Galat. Sahi jawab hai: ${a}.`,
  score: (g, t) => `Aapka score: ${t} mein se ${g}.`,
  notFromClass: "Yeh class mein nahi padhaya gaya. General jaankari:",
  quizIntro: "Chaliye quiz shuru karte hain. Paanch sawaal.",
  keyMissing: "Yeh feature abhi band hai, key set nahi hai.",
};

const en: Phrases = {
  langSet: "Okay, I'll talk to you in English.",
  whichSubject: "Which subject? For example, Physics.",
  started: (s) => `${s} notes started.`,
  notUnderstood: "Sorry, I didn't catch that. Please say it again.",
  didYouMean: (h, g) => `I heard: "${h}". Did you mean: ${g}?`,
  pickBelow: "Please pick an option below.",
  correct: "Correct!",
  wrong: (a) => `Not quite. The right answer is: ${a}.`,
  score: (g, t) => `Your score: ${g} out of ${t}.`,
  notFromClass: "This wasn't covered in class. General explanation:",
  quizIntro: "Let's start the quiz. Five questions.",
  keyMissing: "This feature is off because a key isn't set.",
};

const bn: Phrases = {
  langSet: "ঠিক আছে, আমি আপনার সাথে বাংলায় কথা বলব।",
  whichSubject: "কোন বিষয়? যেমন, Physics।",
  started: (s) => `${s} নোটস শুরু হয়েছে।`,
  notUnderstood: "দুঃখিত, বুঝতে পারিনি। আবার বলুন।",
  didYouMean: (h, g) => `আমি শুনলাম: "${h}"। আপনি কি বলতে চেয়েছেন: ${g}?`,
  pickBelow: "নিচ থেকে বেছে নিন।",
  correct: "সঠিক উত্তর!",
  wrong: (a) => `ভুল। সঠিক উত্তর: ${a}।`,
  score: (g, t) => `আপনার স্কোর: ${t}-এর মধ্যে ${g}।`,
  notFromClass: "এটা ক্লাসে পড়ানো হয়নি। সাধারণ ব্যাখ্যা:",
  quizIntro: "চলুন কুইজ শুরু করি। পাঁচটি প্রশ্ন।",
  keyMissing: "এই ফিচারটি বন্ধ, কী সেট করা নেই।",
};

const mr: Phrases = {
  langSet: "ठीक आहे, मी तुमच्याशी मराठीत बोलेन.",
  whichSubject: "कोणता विषय? उदा. Physics.",
  started: (s) => `${s} नोट्स सुरू झाल्या.`,
  notUnderstood: "माफ करा, समजलं नाही. पुन्हा सांगा.",
  didYouMean: (h, g) => `मी ऐकलं: "${h}". तुम्हाला ${g} म्हणायचं होतं का?`,
  pickBelow: "खालून निवडा.",
  correct: "बरोबर उत्तर!",
  wrong: (a) => `चूक. बरोबर उत्तर: ${a}.`,
  score: (g, t) => `तुमचा स्कोर: ${t} पैकी ${g}.`,
  notFromClass: "हे वर्गात शिकवलं नाही. सामान्य माहिती:",
  quizIntro: "चला क्विझ सुरू करूया. पाच प्रश्न.",
  keyMissing: "हे फीचर बंद आहे, की सेट केलेली नाही.",
};

const te: Phrases = {
  langSet: "సరే, నేను మీతో తెలుగులో మాట్లాడతాను.",
  whichSubject: "ఏ సబ్జెక్ట్? ఉదాహరణకి, Physics.",
  started: (s) => `${s} నోట్స్ మొదలయ్యాయి.`,
  notUnderstood: "క్షమించండి, అర్థం కాలేదు. మళ్ళీ చెప్పండి.",
  didYouMean: (h, g) => `నేను విన్నది: "${h}". మీ ఉద్దేశం ${g} నా?`,
  pickBelow: "కింద నుండి ఎంచుకోండి.",
  correct: "సరైన సమాధానం!",
  wrong: (a) => `తప్పు. సరైన సమాధానం: ${a}.`,
  score: (g, t) => `మీ స్కోర్: ${t} లో ${g}.`,
  notFromClass: "ఇది క్లాస్‌లో చెప్పలేదు. సాధారణ వివరణ:",
  quizIntro: "క్విజ్ మొదలుపెడదాం. ఐదు ప్రశ్నలు.",
  keyMissing: "ఈ ఫీచర్ ఆఫ్‌లో ఉంది, కీ సెట్ చేయలేదు.",
};

const ta: Phrases = {
  langSet: "சரி, நான் உங்களுடன் தமிழில் பேசுவேன்.",
  whichSubject: "எந்த பாடம்? உதாரணமாக, Physics.",
  started: (s) => `${s} நோட்ஸ் தொடங்கியது.`,
  notUnderstood: "மன்னிக்கவும், புரியவில்லை. மீண்டும் சொல்லுங்கள்.",
  didYouMean: (h, g) => `நான் கேட்டது: "${h}". நீங்கள் சொன்னது ${g} ஆ?`,
  pickBelow: "கீழே இருந்து தேர்வு செய்யுங்கள்.",
  correct: "சரியான பதில்!",
  wrong: (a) => `தவறு. சரியான பதில்: ${a}.`,
  score: (g, t) => `உங்கள் மதிப்பெண்: ${t} இல் ${g}.`,
  notFromClass: "இது வகுப்பில் சொல்லப்படவில்லை. பொதுவான விளக்கம்:",
  quizIntro: "வினாடி வினா தொடங்கலாம். ஐந்து கேள்விகள்.",
  keyMissing: "இந்த வசதி இப்போது இல்லை, கீ அமைக்கப்படவில்லை.",
};

const TABLE: Record<string, Phrases> = { "hi-IN": hi, "en-IN": en, "bn-IN": bn, "mr-IN": mr, "te-IN": te, "ta-IN": ta };

export function phrases(lang: string | null | undefined): Phrases {
  return TABLE[lang ?? ""] ?? en;
}

/** Fixed bilingual first-launch question (spoken in Hindi voice). */
export const ASK_LANGUAGE = "Aap kis bhasha mein baat karna chahenge? Which language would you like to use?";
