import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  Globe,
  Heart,
  Play,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Square,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import { BADGE_STAGES } from '../data/badges';
import { LANGUAGE_OPTIONS } from '../i18n/translations';
import { APPEALS_EMAIL } from '../lib/firebase';
import { GUIDELINE_LABELS, LanguageCode } from '../types/store';

interface TipsCopy {
  heading: string;
  subheading: string;
  langLabel: string;
  listen: string;
  stop: string;
  sections: {
    id: string;
    title: string;
    paragraphs: string[];
  }[];
  guidelinesTitle: string;
  badgesTitle: string;
  badgesSub: string;
  createBtn: string;
  viewBtn: string;
}

const TIPS_TRANSLATIONS: Record<LanguageCode, TipsCopy> = {
  en: {
    heading: 'Guide & Help Center',
    subheading: 'Independent guide for Novexa Store visitors and creators.',
    langLabel: 'Tips Language',
    listen: 'Listen',
    stop: 'Stop',
    sections: [
      {
        id: 'autoplay',
        title: 'How Novexa Store & Auto Play Work',
        paragraphs: [
          'Browse approved web apps and games across Store, Apps, and Games. Tap Auto Play to launch any release immediately inside the built-in viewer without installing anything.',
          'If a third-party website blocks embedding, tap Open in New Tab inside the viewer bar. Real session time accumulates automatically toward lifetime creator monetization.',
        ],
      },
      {
        id: 'support',
        title: 'Channel Support & LCC License Tags',
        paragraphs: [
          'Every app displays a clickable LCC: @Handle license tag below its name. Tap it to visit the studio Public Channel Page, view its verification and Monetized Creator badge, and tap the pink SUPPORT button (one support per user per channel).',
        ],
      },
      {
        id: 'device-rule',
        title: '1-Device-1-Channel Rule & Simple Setup',
        paragraphs: [
          'To keep creator spaces authentic and fair, each device can create at most one channel. Open the top-right three-line Menu Drawer and tap Create a Channel to get started in three quick steps without needing a Novexa Mail login.',
        ],
      },
      {
        id: 'monetization',
        title: '4 Monetization Criteria (Lifetime 20 Hours)',
        paragraphs: [
          'Novexa Store tracks four requirements with zero expiry day limits: 1) 300 Supporters, 2) 1,000 Unique User Auto Plays or 3,000 Total clicks, 3) 20 Hours (1,200 minutes) of lifetime App Usage Time, and 4) all 5 Community Guidelines showing green None.',
          'Once all four criteria turn green, the Join Partner Program button unlocks automatically inside Creator Studio.',
        ],
      },
    ],
    guidelinesTitle: '5 Community Guidelines, Auto-Suspend & Appeals',
    badgesTitle: '10-Stage, 150-Badge Verification System',
    badgesSub: '100 Supporters unlocks Badge #1 (Black Checkmark); 300+ unlocks Badges #2–#150 up to 3 Crore (30M).',
    createBtn: 'Create a Channel',
    viewBtn: 'View Channel',
  },
  bn: {
    heading: 'গাইড ও হেল্প সেন্টার',
    subheading: 'Novexa Store-এর দর্শক ও ক্রিয়েটরদের জন্য স্বতন্ত্র গাইড।',
    langLabel: 'টিপসের ভাষা',
    listen: 'শুনুন',
    stop: 'থামান',
    sections: [
      {
        id: 'autoplay',
        title: 'Novexa Store ও Auto Play কীভাবে কাজ করে',
        paragraphs: [
          'Store, Apps এবং Games ট্যাব থেকে যেকোনো অনুমোদিত ওয়েব অ্যাপ বা গেম ব্রাউজ করুন। ডাউনলোড বা ইনস্টল ছাড়াই সরাসরি অ্যাপের ভেতরে চালাতে Auto Play বাটনে ট্যাপ করুন।',
          'কোনো ওয়েবসাইট এম্বেড ব্লক করলে ভিউয়ার বার থেকে Open in New Tab ব্যবহার করুন। আপনার প্রকৃত ব্যবহারের সময় ক্রিয়েটরের লাইফটাইম মনিটাইজেশনে যুক্ত হয়।',
        ],
      },
      {
        id: 'support',
        title: 'চ্যানেল সাপোর্ট ও LCC লাইসেন্স ট্যাগ',
        paragraphs: [
          'প্রতিটি অ্যাপের নামের নিচে LCC: @Handle ট্যাগ থাকে। এতে ক্লিক করে ক্রিয়েটরের পাবলিক চ্যানেলে যান এবং বড় গোলাপি SUPPORT বাটনে ট্যাপ করে সাপোর্ট দিন (প্রতি ইউজার প্রতি চ্যানেলে ১ বার)।',
        ],
      },
      {
        id: 'device-rule',
        title: 'প্রতি ডিভাইসে ১টি চ্যানেল নিয়ম',
        paragraphs: [
          'প্ল্যাটফর্মের মান বজায় রাখতে একটি ডিভাইস থেকে সর্বোচ্চ ১টি চ্যানেলই তৈরি করা যায়। ডানদিকের থ্রি-লাইন মেনু খুলে Create a Channel বাটনে ট্যাপ করে ৩টি সহজ ধাপে চ্যানেল তৈরি করুন।',
        ],
      },
      {
        id: 'monetization',
        title: '৪টি মনিটাইজেশন শর্ত (লাইফটাইম ২০ ঘণ্টা)',
        paragraphs: [
          'কোনো সময়ের সীমা ছাড়াই লাইফটাইম ৪টি শর্ত পূরণ হলে মনিটাইজেশন চালু হয়: ১) ৩০০ সাপোর্টার, ২) ১,০০০ ইউনিক ইউজার বা ৩,০০০ মোট Auto Play, ৩) ২০ ঘণ্টা (১,২০০ মিনিট) অ্যাপ ব্যবহারের সময় এবং ৪) ৫টি কমিউনিটি গাইডলাইন সবুজ None থাকা।',
          'সব শর্ত পূরণ হলেই Creator Studio-তে Join Partner Program বাটনটি স্বয়ংক্রিয়ভাবে আনলক হয়ে যায়।',
        ],
      },
    ],
    guidelinesTitle: '৫টি কমিউনিটি গাইডলাইন, অটো-সাসপেন্ড ও আপিল',
    badgesTitle: '১০ ধাপের ১৫০টি ভেরিফিকেশন ব্যাজ সিস্টেম',
    badgesSub: '১০০ সাপোর্টারে ব্যাজ #১ (কালো টিক); ৩০০+ সাপোর্টারে ব্যাজ #২ থেকে #১৫০ (৩ কোটি পর্যন্ত)।',
    createBtn: 'চ্যানেল তৈরি করুন',
    viewBtn: 'চ্যানেল দেখুন',
  },
  hi: {
    heading: 'गाइड और सहायता केंद्र',
    subheading: 'Novexa Store के विज़िटर्स और क्रिएटर्स के लिए स्वतंत्र गाइड।',
    langLabel: 'टिप्स भाषा',
    listen: 'सुनें',
    stop: 'रोकें',
    sections: [
      {
        id: 'autoplay',
        title: 'Novexa Store और Auto Play कैसे काम करते हैं',
        paragraphs: [
          'Store, Apps और Games में स्वीकृत वेब ऐप्स और गेम्स ब्राउज़ करें। बिना कुछ डाउनलोड या इंस्टॉल किए सीधे इन-ऐप व्यूअर में चलाने के लिए Auto Play दबाएँ।',
          'यदि कोई बाहरी साइट एम्बेडिंग ब्लॉक करती है, तो व्यूअर में Open in New Tab का उपयोग करें। वास्तविक उपयोग समय क्रिएटर के लाइफ़टाइम मोनेटाइज़ेशन में जुड़ता है।',
        ],
      },
      {
        id: 'support',
        title: 'चैनल सपोर्ट और LCC लाइसेंस टैग',
        paragraphs: [
          'हर ऐप के नीचे क्लिक करने योग्य LCC: @Handle टैग दिखता है। क्रिएटर का पब्लिक चैनल देखने और गुलाबी SUPPORT बटन दबाने के लिए उस पर टैप करें (प्रति यूज़र प्रति चैनल 1 सपोर्ट)।',
        ],
      },
      {
        id: 'device-rule',
        title: '1-डिवाइस-1-चैनल नियम',
        paragraphs: [
          'निष्पक्षता के लिए प्रत्येक डिवाइस केवल 1 चैनल बना सकता है। दाईं ओर तीन-लाइन मेनू खोलें और 3 आसान चरणों में चैनल बनाने के लिए Create a Channel पर टैप करें।',
        ],
      },
      {
        id: 'monetization',
        title: '4 मोनेटाइज़ेशन नियम (लाइफ़टाइम 20 घंटे)',
        paragraphs: [
          'बिना किसी दिन की सीमा के 4 नियम पूरे करने होते हैं: 1) 300 सपोर्टर्स, 2) 1,000 यूनिक या 3,000 कुल Auto Play, 3) 20 घंटे (1,200 मिनट) ऐप उपयोग समय, और 4) सभी 5 कम्युनिटी गाइडलाइन्स का हरा None होना।',
          'सभी नियम पूरे होते ही Creator Studio में Join Partner Program बटन अपने आप अनलॉक हो जाता है।',
        ],
      },
    ],
    guidelinesTitle: '5 कम्युनिटी गाइडलाइन्स, ऑटो-सस्पेंड और अपील',
    badgesTitle: '10-स्टेज, 150-बैज वेरिफिकेशन सिस्टम',
    badgesSub: '100 सपोर्टर्स पर बैज #1; 300+ सपोर्टर्स पर बैज #2–#150 (3 करोड़ तक)।',
    createBtn: 'चैनल बनाएं',
    viewBtn: 'चैनल देखें',
  },
  ta: {
    heading: 'வழிகாட்டி & உதவி மையம்',
    subheading: 'Novexa Store பார்வையாளர்கள் மற்றும் படைப்பாளர்களுக்கான தனி வழிகாட்டி.',
    langLabel: 'டிப்ஸ் மொழி',
    listen: 'கேள்',
    stop: 'நிறுத்து',
    sections: [
      {
        id: 'autoplay',
        title: 'Novexa Store & Auto Play செயல்படும் விதம்',
        paragraphs: [
          'Store, Apps மற்றும் Games ஆகியவற்றில் அங்கீகரிக்கப்பட்ட ஆப்ஸ் மற்றும் கேம்களைப் பார்க்கவும். எதையும் நிறுவாமல் உடனடியாக இயக்க Auto Play பொத்தானைத் தட்டவும்.',
          'வெளி இணையதளம் உட்பொதிப்பைத் தடுத்தால் Open in New Tab பயன்படுத்தவும். உங்கள் உண்மையான பயன்பாட்டு நேரம் படைப்பாளரின் வாழ்நாள் வருமானத்தில் சேரும்.',
        ],
      },
      {
        id: 'support',
        title: 'சேனல் ஆதரவு & LCC உரிமக் குறிச்சொல்',
        paragraphs: [
          'ஒவ்வொரு ஆப் கீழும் LCC: @Handle குறிச்சொல் உள்ளது. அதைத் தட்டி பொது சேனலுக்குச் சென்று இளஞ்சிவப்பு SUPPORT பொத்தானை அழுத்தவும் (ஒரு சேனலுக்கு ஒரு ஆதரவு).',
        ],
      },
      {
        id: 'device-rule',
        title: '1 சாதனம் - 1 சேனல் விதி',
        paragraphs: [
          'நியாயமான பயன்பாட்டிற்காக ஒவ்வொரு சாதனமும் 1 சேனலை மட்டுமே உருவாக்க முடியும். வலதுபுற மெனு திறந்து Create a Channel மூலம் 3 படிகளில் தொடங்கவும்.',
        ],
      },
      {
        id: 'monetization',
        title: '4 வருமான விதிகள் (வாழ்நாள் 20 மணி நேரம்)',
        paragraphs: [
          'கால வரம்பின்றி 4 நிபந்தனைகள்: 1) 300 ஆதரவாளர்கள், 2) 1,000 தனிப்பட்ட அல்லது 3,000 மொத்த Auto Play, 3) 20 மணி நேரம் (1,200 நிமிடங்கள்) பயன்பாட்டு நேரம், 4) 5 சமூக விதிகளும் பச்சை None நிலையில் இருத்தல்.',
          'நான்கும் முடிந்ததும் Creator Studio-வில் Join Partner Program தானாகத் திறக்கும்.',
        ],
      },
    ],
    guidelinesTitle: '5 சமூக விதிகள், தானியங்கி இடைநீக்கம் & மேல்முறையீடு',
    badgesTitle: '10-நிலை, 150-பேட்ஜ் சரிபார்ப்பு அமைப்பு',
    badgesSub: '100 ஆதரவாளர்களில் பேட்ஜ் #1; 300+ முதல் #2–#150 (3 கோடி வரை).',
    createBtn: 'சேனல் உருவாக்கு',
    viewBtn: 'சேனலைப் பார்',
  },
  te: {
    heading: 'గైడ్ & సహాయ కేంద్రం',
    subheading: 'Novexa Store సందర్శకులు మరియు క్రియేటర్ల కోసం ప్రత్యేక గైడ్.',
    langLabel: 'టిప్స్ భాష',
    listen: 'వినండి',
    stop: 'ఆపండి',
    sections: [
      {
        id: 'autoplay',
        title: 'Novexa Store & Auto Play ఎలా పనిచేస్తాయి',
        paragraphs: [
          'Store, Apps మరియు Games లో ఆమోదించబడిన యాప్స్ మరియు గేమ్స్ చూడండి. ఇన్‌స్టాల్ చేయకుండానే వెంటనే ఆడటానికి Auto Play నొక్కండి.',
          'ఏదైనా సైట్ ఎంబెడ్డింగ్‌ను బ్లాక్ చేస్తే Open in New Tab ఉపయోగించండి. అసలు వినియోగ సమయం క్రియేటర్ జీవితకాల మానిటైజేషన్‌కు కలుస్తుంది.',
        ],
      },
      {
        id: 'support',
        title: 'ఛానెల్ సపోర్ట్ & LCC లైసెన్స్ ట్యాగ్',
        paragraphs: [
          'ప్రతి యాప్ కింద LCC: @Handle ట్యాగ్ ఉంటుంది. దాన్ని ట్యాప్ చేసి పబ్లిక్ ఛానెల్‌కు వెళ్లి పింక్ SUPPORT బటన్ నొక్కండి.',
        ],
      },
      {
        id: 'device-rule',
        title: '1-డివైస్-1-ఛానెల్ నియమం',
        paragraphs: [
          'ప్రతి పరికరం గరిష్టంగా 1 ఛానెల్ మాత్రమే సృష్టించగలదు. కుడివైపు మెనూ తెరిచి Create a Channel ద్వారా 3 దశల్లో ఛానెల్ సృష్టించండి.',
        ],
      },
      {
        id: 'monetization',
        title: '4 మానిటైజేషన్ నియమాలు (జీవితకాలం 20 గంటలు)',
        paragraphs: [
          'రోజుల పరిమితి లేకుండా 4 అర్హతలు: 1) 300 సపోర్టర్లు, 2) 1,000 ప్రత్యేక లేదా 3,000 మొత్తం Auto Play, 3) 20 గంటలు (1,200 నిమిషాలు) వినియోగ సమయం, 4) 5 కమ్యూనిటీ మార్గదర్శకాలు ఆకుపచ్చ None గా ఉండాలి.',
          'అన్నీ పూర్తయిన తర్వాత Join Partner Program బటన్ Creator Studio లో అన్‌లాక్ అవుతుంది.',
        ],
      },
    ],
    guidelinesTitle: '5 కమ్యూనిటీ మార్గదర్శకాలు, ఆటో-సస్పెండ్ & అప్పీల్',
    badgesTitle: '10-దశలు, 150-బ్యాడ్జ్ వెరిఫికేషన్ సిస్టమ్',
    badgesSub: '100 సపోర్టర్లలో బ్యాడ్జ్ #1; 300+ నుండి #2–#150 (3 కోట్ల వరకు).',
    createBtn: 'ఛానెల్ సృష్టించండి',
    viewBtn: 'ఛానెల్ చూడండి',
  },
  mr: {
    heading: 'मार्गदर्शक व मदत केंद्र',
    subheading: 'Novexa Store वापरकर्ते आणि क्रिएटर्ससाठी स्वतंत्र मार्गदर्शक.',
    langLabel: 'टिप्स भाषा',
    listen: 'ऐका',
    stop: 'थांबवा',
    sections: [
      {
        id: 'autoplay',
        title: 'Novexa Store आणि Auto Play कसे कार्य करतात',
        paragraphs: [
          'Store, Apps आणि Games मध्ये मंजूर वेब अ‍ॅप्स व गेम्स पहा. कोणतेही इन्स्टॉलेशन न करता थेट चालवण्यासाठी Auto Play बटणावर टॅप करा.',
          'एखादी बाह्य साइट एम्बेड ब्लॉक करत असल्यास Open in New Tab वापरा. वापरलेला वेळ क्रिएटरच्या आजीवन मोनेटायझेशनमध्ये जोडला जातो.',
        ],
      },
      {
        id: 'support',
        title: 'चॅनेल सपोर्ट आणि LCC लायसन्स टॅग',
        paragraphs: [
          'प्रत्येक अ‍ॅपखाली LCC: @Handle टॅग दिसतो. क्रिएटरचे चॅनेल उघडून गुलाबी SUPPORT बटण दाबण्यासाठी त्यावर टॅप करा.',
        ],
      },
      {
        id: 'device-rule',
        title: '१-डिव्हाइस-१-चॅनेल नियम',
        paragraphs: [
          'प्रत्येक डिव्हाइसवर कमाल १ चॅनेल तयार करता येते. उजव्या बाजूचा मेनू उघडा आणि Create a Channel वर टॅप करून ३ सोप्या टप्प्यांत सुरुवात करा.',
        ],
      },
      {
        id: 'monetization',
        title: '४ मोनेटायझेशन अटी (आजीवन २० तास)',
        paragraphs: [
          'कोणत्याही दिवसाच्या मर्यादेशिवाय ४ अटी: १) ३०० सपोर्टर्स, २) १,००० युनिक किंवा ३,००० एकूण Auto Play, ३) २० तास (१,२०० मिनिटे) वापर वेळ, ४) सर्व ५ नियम हिरवे None असणे.',
          'चारही अटी पूर्ण झाल्यावर Creator Studio मध्ये Join Partner Program आपोआप सुरू होते.',
        ],
      },
    ],
    guidelinesTitle: '५ कम्युनिटी नियम, ऑटो-सस्पेंड आणि अपील',
    badgesTitle: '१०-टप्प्यांची १५०-बॅज व्हेरिफिकेशन प्रणाली',
    badgesSub: '१०० सपोर्टर्सवर बॅज #१; ३००+ वर #२–#१५० (३ कोटींपर्यंत).',
    createBtn: 'चॅनेल तयार करा',
    viewBtn: 'चॅनेल पहा',
  },
  gu: {
    heading: 'માર્ગદર્શિકા અને સહાય કેન્દ્ર',
    subheading: 'Novexa Store ના મુલાકાતીઓ અને ક્રિએટર્સ માટે સ્વતંત્ર માર્ગદર્શિકા.',
    langLabel: 'ટિપ્સ ભાષા',
    listen: 'સાંભળો',
    stop: 'રોકો',
    sections: [
      {
        id: 'autoplay',
        title: 'Novexa Store અને Auto Play કેવી રીતે કામ કરે છે',
        paragraphs: [
          'Store, Apps અને Games માં મંજૂર થયેલ વેબ એપ્સ અને ગેમ્સ જુઓ. કશું ઇન્સ્ટોલ કર્યા વિના તરત ચલાવવા Auto Play પર ટેપ કરો.',
          'જો કોઈ વેબસાઇટ એમ્બેડ બ્લોક કરે, તો Open in New Tab વાપરો. વાસ્તવિક વપરાશ સમય ક્રિએટરના લાઇફટાઇમ મોનેટાઇઝેશનમાં ઉમેરાય છે.',
        ],
      },
      {
        id: 'support',
        title: 'ચેનલ સપોર્ટ અને LCC લાઇસન્સ ટેગ',
        paragraphs: [
          'દરેક એપ નીચે LCC: @Handle ટેગ દેખાય છે. તેના પર ટેપ કરીને પબ્લિક ચેનલ ખોલો અને ગુલાબી SUPPORT બટન દબાવો.',
        ],
      },
      {
        id: 'device-rule',
        title: '૧-ડિવાઇસ-૧-ચેનલ નિયમ',
        paragraphs: [
          'દરેક ડિવાઇસ વધુમાં વધુ ૧ ચેનલ બનાવી શકે છે. જમણી બાજુનું મેનૂ ખોલી Create a Channel પર ટેપ કરીને ૩ સરળ પગલાંમાં ચેનલ બનાવો.',
        ],
      },
      {
        id: 'monetization',
        title: '૪ મોનેટાઇઝેશન શરતો (લાઇફટાઇમ ૨૦ કલાક)',
        paragraphs: [
          'કોઈ સમયમર્યાદા વિના ૪ શરતો: ૧) ૩૦૦ સપોર્ટર્સ, ૨) ૧,૦૦૦ યુનિક અથવા ૩,૦૦૦ કુલ Auto Play, ૩) ૨૦ કલાક (૧,૨૦૦ મિનિટ) એપ વપરાશ સમય, ૪) બધા ૫ નિયમો લીલા None હોય.',
          'બધી શરતો પૂર્ણ થતાં Creator Studio માં Join Partner Program બટન અનલોક થાય છે.',
        ],
      },
    ],
    guidelinesTitle: '૫ કોમ્યુનિટી નિયમો, ઓટો-સસ્પેન્ડ અને અપીલ',
    badgesTitle: '૧૦-તબક્કાની ૧૫૦-બેજ વેરિફિકેશન સિસ્ટમ',
    badgesSub: '૧૦૦ સપોર્ટર્સ પર બેજ #૧; ૩૦૦+ પર #૨–#૧૫૦ (૩ કરોડ સુધી).',
    createBtn: 'ચેનલ બનાવો',
    viewBtn: 'ચેનલ જુઓ',
  },
  kn: {
    heading: 'ಮಾರ್ಗದರ್ಶಿ ಮತ್ತು ಸಹಾಯ ಕೇಂದ್ರ',
    subheading: 'Novexa Store ಸಂದರ್ಶಕರು ಮತ್ತು ಕ್ರಿಯೇಟರ್‌ಗಳಿಗಾಗಿ ಸ್ವತಂತ್ರ ಮಾರ್ಗದರ್ಶಿ.',
    langLabel: 'ಟಿಪ್ಸ್ ಭಾಷೆ',
    listen: 'ಕೇಳಿ',
    stop: 'ನಿಲ್ಲಿಸಿ',
    sections: [
      {
        id: 'autoplay',
        title: 'Novexa Store ಮತ್ತು Auto Play ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತವೆ',
        paragraphs: [
          'Store, Apps ಮತ್ತು Games ನಲ್ಲಿ ಅನುಮೋದಿತ ವೆಬ್ ಆ್ಯಪ್‌ಗಳು ಮತ್ತು ಗೇಮ್‌ಗಳನ್ನು ನೋಡಿ. ಏನನ್ನೂ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡದೆ ತಕ್ಷಣ ತೆರೆಯಲು Auto Play ಒತ್ತಿರಿ.',
          'ಯಾವುದೇ ಸೈಟ್ ಎಂಬೆಡ್ ನಿರ್ಬಂಧಿಸಿದರೆ Open in New Tab ಬಳಸಿ. ನಿಜವಾದ ಬಳಕೆಯ ಸಮಯ ಕ್ರಿಯೇಟರ್‌ನ ಜೀವಮಾನ ಹಣಗಳಿಕೆಗೆ ಸೇರುತ್ತದೆ.',
        ],
      },
      {
        id: 'support',
        title: 'ಚಾನೆಲ್ ಬೆಂಬಲ ಮತ್ತು LCC ಪರವಾನಗಿ ಟ್ಯಾಗ್',
        paragraphs: [
          'ಪ್ರತಿ ಆ್ಯಪ್ ಕೆಳಗೆ LCC: @Handle ಟ್ಯಾಗ್ ಇದೆ. ಅದನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ ಸಾರ್ವಜನಿಕ ಚಾನೆಲ್‌ಗೆ ಹೋಗಿ ಗುಲಾಬಿ SUPPORT ಬಟನ್ ಒತ್ತಿರಿ.',
        ],
      },
      {
        id: 'device-rule',
        title: '1-ಸಾಧನ-1-ಚಾನೆಲ್ ನಿಯಮ',
        paragraphs: [
          'ಪ್ರತಿ ಸಾಧನದಿಂದ ಗರಿಷ್ಠ 1 ಚಾನೆಲ್ ಮಾತ್ರ ರಚಿಸಬಹುದು. ಬಲಭಾಗದ ಮೆನು ತೆರೆದು Create a Channel ಮೂಲಕ 3 ಹಂತಗಳಲ್ಲಿ ಪ್ರಾರಂಭಿಸಿ.',
        ],
      },
      {
        id: 'monetization',
        title: '4 ಹಣಗಳಿಕೆ ನಿಯಮಗಳು (ಜೀವಮಾನ 20 ಗಂಟೆಗಳು)',
        paragraphs: [
          'ದಿನಗಳ ಮಿತಿಯಿಲ್ಲದೆ 4 ನಿಯಮಗಳು: 1) 300 ಬೆಂಬಲಿಗರು, 2) 1,000 ಅನನ್ಯ ಅಥವಾ 3,000 ಒಟ್ಟು Auto Play, 3) 20 ಗಂಟೆಗಳು (1,200 ನಿಮಿಷಗಳು) ಬಳಕೆ ಸಮಯ, 4) ಎಲ್ಲಾ 5 ನಿಯಮಗಳು ಹಸಿರು None ಆಗಿರಬೇಕು.',
          'ಎಲ್ಲಾ 4 ಪೂರ್ಣಗೊಂಡಾಗ Creator Studio ನಲ್ಲಿ Join Partner Program ಬಟನ್ ಅನ್‌ಲಾಕ್ ಆಗುತ್ತದೆ.',
        ],
      },
    ],
    guidelinesTitle: '5 ಸಮುದಾಯ ನಿಯಮಗಳು, ಆಟೋ-ಸಸ್ಪೆಂಡ್ ಮತ್ತು ಮೇಲ್ಮನವಿ',
    badgesTitle: '10-ಹಂತದ, 150-ಬ್ಯಾಡ್ಜ್ ಪರಿಶೀಲನಾ ವ್ಯವಸ್ಥೆ',
    badgesSub: '100 ಬೆಂಬಲಿಗರಲ್ಲಿ ಬ್ಯಾಡ್ಜ್ #1; 300+ ರಿಂದ #2–#150 (3 ಕೋಟಿವರೆಗೆ).',
    createBtn: 'ಚಾನೆಲ್ ರಚಿಸಿ',
    viewBtn: 'ಚಾನೆಲ್ ನೋಡಿ',
  },
  ml: {
    heading: 'ഗൈഡും സഹായ കേന്ദ്രവും',
    subheading: 'Novexa Store സന്ദർശകർക്കും ക്രിയേറ്റർമാർക്കുമുള്ള സ്വതന്ത്ര ഗൈഡ്.',
    langLabel: 'ടിപ്സ് ഭാഷ',
    listen: 'കേൾക്കുക',
    stop: 'നിർത്തുക',
    sections: [
      {
        id: 'autoplay',
        title: 'Novexa Store ഉം Auto Play ഉം എങ്ങനെ പ്രവർത്തിക്കുന്നു',
        paragraphs: [
          'Store, Apps, Games എന്നിവയിൽ അംഗീകരിച്ച വെബ് ആപ്പുകളും ഗെയിമുകളും കാണുക. ഒന്നും ഇൻസ്റ്റാൾ ചെയ്യാതെ നേരിട്ട് പ്രവർത്തിപ്പിക്കാൻ Auto Play ടാപ്പ് ചെയ്യുക.',
          'ഏതെങ്കിലും വെബ്സൈറ്റ് എംബഡിംഗ് തടഞ്ഞാൽ Open in New Tab ഉപയോഗിക്കുക. യഥാർത്ഥ ഉപയോഗ സമയം ക്രിയേറ്ററുടെ ആജീവനാന്ത മോണിറ്റൈസേഷനിലേക്ക് ചേരും.',
        ],
      },
      {
        id: 'support',
        title: 'ചാനൽ പിന്തുണയും LCC ലൈസൻസ് ടാഗും',
        paragraphs: [
          'ഓരോ ആപ്പിനും താഴെ LCC: @Handle ടാഗ് കാണാം. പബ്ലിക് ചാനലിൽ പോയി പിങ്ക് SUPPORT ബട്ടൺ അമർത്താൻ അതിൽ ടാപ്പ് ചെയ്യുക.',
        ],
      },
      {
        id: 'device-rule',
        title: '1-ഡിവൈസ്-1-ചാനൽ നിയമം',
        paragraphs: [
          'ഓരോ ഉപകരണത്തിനും പരമാവധി 1 ചാനൽ മാത്രമേ തുടങ്ങാൻ കഴിയൂ. വലതുവശത്തെ മെനു തുറന്ന് Create a Channel ടാപ്പ് ചെയ്ത് 3 ലളിത ഘട്ടങ്ങളിലൂടെ തുടങ്ങുക.',
        ],
      },
      {
        id: 'monetization',
        title: '4 മോണിറ്റൈസേഷൻ മാനദണ്ഡങ്ങൾ (ആജീവനാന്തം 20 മണിക്കൂർ)',
        paragraphs: [
          'ദിവസപരിധിയില്ലാതെ 4 നിബന്ധനകൾ: 1) 300 സപ്പോർട്ടർമാർ, 2) 1,000 യുണീക്ക് അല്ലെങ്കിൽ 3,000 ആകെ Auto Play, 3) 20 മണിക്കൂർ (1,200 മിനിറ്റ്) ആപ്പ് ഉപയോഗ സമയം, 4) എല്ലാ 5 മാർഗ്ഗനിർദ്ദേശങ്ങളും പച്ച None ആയിരിക്കുക.',
          'നാലും പൂർത്തിയാകുമ്പോൾ Creator Studio-യിൽ Join Partner Program സ്വയം തുറക്കും.',
        ],
      },
    ],
    guidelinesTitle: '5 കമ്മ്യൂണിറ്റി നിയമങ്ങൾ, ഓട്ടോ-സസ്പെൻഡ് & അപ്പീൽ',
    badgesTitle: '10-ഘട്ടം, 150-ബാഡ്ജ് വെരിഫിക്കേഷൻ സിസ്റ്റം',
    badgesSub: '100 സപ്പോർട്ടർമാരിൽ ബാഡ്ജ് #1; 300+ മുതൽ #2–#150 (3 കോടി വരെ).',
    createBtn: 'ചാനൽ തുടങ്ങുക',
    viewBtn: 'ചാനൽ കാണുക',
  },
  es: {
    heading: 'Guía y Centro de Ayuda',
    subheading: 'Guía independiente para visitantes y creadores de Novexa Store.',
    langLabel: 'Idioma de consejos',
    listen: 'Escuchar',
    stop: 'Detener',
    sections: [
      {
        id: 'autoplay',
        title: 'Cómo funcionan Novexa Store y Auto Play',
        paragraphs: [
          'Explora apps web y juegos aprobados en Tienda, Apps y Juegos. Pulsa Auto Play para abrir cualquier lanzamiento al instante en el visor integrado sin instalar nada.',
          'Si un sitio externo bloquea la inserción, usa Abrir en nueva pestaña en el visor. El tiempo real de sesión suma para la monetización de por vida del creador.',
        ],
      },
      {
        id: 'support',
        title: 'Apoyo al canal y etiquetas LCC',
        paragraphs: [
          'Cada app muestra una etiqueta LCC: @Handle debajo de su nombre. Tócala para visitar la página pública del canal y pulsar el botón rosa SUPPORT.',
        ],
      },
      {
        id: 'device-rule',
        title: 'Regla de 1 canal por dispositivo',
        paragraphs: [
          'Cada dispositivo puede crear como máximo un canal. Abre el menú de tres líneas arriba a la derecha y toca Crear un canal para empezar en tres pasos rápidos.',
        ],
      },
      {
        id: 'monetization',
        title: '4 criterios de monetización (20 horas de por vida)',
        paragraphs: [
          'Sin límite de días de vencimiento: 1) 300 seguidores, 2) 1.000 usuarios únicos o 3.000 clics en Auto Play, 3) 20 horas (1.200 minutos) de uso total, y 4) las 5 normas comunitarias en verde None.',
          'Cuando los cuatro criterios estén en verde, el botón Unirse al Programa de Socios se desbloquea automáticamente.',
        ],
      },
    ],
    guidelinesTitle: '5 normas comunitarias, suspensión automática y apelaciones',
    badgesTitle: 'Sistema de verificación de 10 etapas y 150 insignias',
    badgesSub: '100 seguidores desbloquean la insignia #1; 300+ desbloquean de #2 a #150 (hasta 30M).',
    createBtn: 'Crear un canal',
    viewBtn: 'Ver canal',
  },
  fr: {
    heading: "Guide et Centre d'aide",
    subheading: 'Guide indépendant pour les visiteurs et créateurs de Novexa Store.',
    langLabel: 'Langue des astuces',
    listen: 'Écouter',
    stop: 'Arrêter',
    sections: [
      {
        id: 'autoplay',
        title: 'Fonctionnement de Novexa Store et Auto Play',
        paragraphs: [
          'Parcourez les apps web et jeux approuvés dans Boutique, Apps et Jeux. Appuyez sur Auto Play pour lancer instantanément une application sans rien installer.',
          "Si un site externe bloque l'intégration, utilisez Ouvrir dans un nouvel onglet. Le temps réel d'utilisation compte pour la monétisation à vie du créateur.",
        ],
      },
      {
        id: 'support',
        title: 'Soutien de chaîne et balises LCC',
        paragraphs: [
          'Chaque application affiche une balise LCC: @Handle cliquable. Touchez-la pour ouvrir la chaîne publique et appuyer sur le bouton rose SUPPORT.',
        ],
      },
      {
        id: 'device-rule',
        title: 'Règle 1 appareil = 1 chaîne',
        paragraphs: [
          'Chaque appareil peut créer au maximum une chaîne. Ouvrez le menu à trois lignes en haut à droite et appuyez sur Créer une chaîne pour démarrer en 3 étapes.',
        ],
      },
      {
        id: 'monetization',
        title: '4 critères de monétisation (20 heures à vie)',
        paragraphs: [
          "Sans limite d'expiration : 1) 300 soutiens, 2) 1 000 utilisateurs uniques ou 3 000 clics Auto Play, 3) 20 heures (1 200 minutes) d'utilisation cumulée, et 4) les 5 règles en vert None.",
          'Une fois les 4 critères validés, le bouton Rejoindre le Programme Partenaire se débloque automatiquement dans Creator Studio.',
        ],
      },
    ],
    guidelinesTitle: '5 règles communautaires, suspension auto et appels',
    badgesTitle: 'Système de vérification de 10 paliers et 150 badges',
    badgesSub: '100 soutiens débloquent le badge #1 ; 300+ débloquent les badges #2 à #150 (jusqu’à 30M).',
    createBtn: 'Créer une chaîne',
    viewBtn: 'Voir la chaîne',
  },
};

const SPEECH_LOCALE: Record<LanguageCode, string> = {
  en: 'en-US',
  bn: 'bn-BD',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  es: 'es-ES',
  fr: 'fr-FR',
};

export function TipsView({
  language,
  onCreateChannel,
  hasDeviceChannel,
  onViewChannel,
}: {
  language?: LanguageCode;
  onCreateChannel: () => void;
  hasDeviceChannel: boolean;
  onViewChannel: () => void;
}) {
  // Syncs with the app's global language while also allowing manual override
  const [tipsLang, setTipsLang] = useState<LanguageCode>(language || 'en');
  const [speakingCardId, setSpeakingCardId] = useState<string | null>(null);
  const copy = TIPS_TRANSLATIONS[tipsLang];

  useEffect(() => {
    if (language) {
      setTipsLang(language);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setSpeakingCardId(null);
    }
  }, [language]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleSpeak = (cardId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    if (speakingCardId === cardId) {
      synth.cancel();
      setSpeakingCardId(null);
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LOCALE[tipsLang];
    utterance.rate = 0.98;
    utterance.onend = () => setSpeakingCardId(null);
    utterance.onerror = () => setSpeakingCardId(null);
    setSpeakingCardId(cardId);
    synth.speak(utterance);
  };

  const renderSpeakButton = (cardId: string, text: string) => {
    const active = speakingCardId === cardId;
    return (
      <button
        type="button"
        onClick={() => handleToggleSpeak(cardId, text)}
        aria-label={active ? copy.stop : copy.listen}
        className={`min-h-[42px] px-4 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap ${
          active ? 'autoplay-btn' : 'secondary-btn'
        }`}
      >
        {active ? (
          <Square className="h-3.5 w-3.5 fill-current shrink-0" />
        ) : (
          <Volume2 className="h-4 w-4 text-[#0284c7] shrink-0" />
        )}
        <span>{active ? copy.stop : copy.listen}</span>
      </button>
    );
  };

  const sectionIcons = [Play, Heart, Smartphone, TrendingUp];

  return (
    <div className="space-y-5">
      {/* Header + Independent Tips Language Dropdown (11 Clean LTR Languages) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-[#0f172a]">{copy.heading}</h1>
          <p className="text-sm text-slate-600 mt-1">{copy.subheading}</p>
        </div>

        <div className="relative shrink-0 w-full sm:w-56">
          <Globe className="h-4 w-4 text-[#0284c7] pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
          <select
            aria-label={copy.langLabel}
            value={tipsLang}
            onChange={(e) => {
              if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
                setSpeakingCardId(null);
              }
              setTipsLang(e.target.value as LanguageCode);
            }}
            className="w-full min-h-[48px] appearance-none pl-10 pr-9 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-[#0f172a] cursor-pointer focus:outline-none focus:border-[#0284c7]"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.displayLabel}
              </option>
            ))}
          </select>
          <ChevronDown className="h-4 w-4 text-slate-500 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Core Guide Cards with FREE Web Speech API Speaker */}
      {copy.sections.map((sec, idx) => {
        const Icon = sectionIcons[idx] || CheckCircle2;
        const fullText = `${sec.title}. ${sec.paragraphs.join(' ')}`;
        return (
          <section key={sec.id} className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 text-[#0284c7] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-[#0f172a] leading-snug break-words">
                  {sec.title}
                </h2>
              </div>
              {renderSpeakButton(sec.id, fullText)}
            </div>

            {sec.paragraphs.map((p) => (
              <p key={p} className="text-sm text-slate-700 leading-relaxed">
                {p}
              </p>
            ))}

            {sec.id === 'device-rule' && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={hasDeviceChannel ? onViewChannel : onCreateChannel}
                  className={`min-h-[48px] px-6 rounded-full text-sm font-semibold cursor-pointer inline-flex items-center justify-center ${
                    hasDeviceChannel ? 'autoplay-btn' : 'install-btn'
                  }`}
                >
                  {hasDeviceChannel ? copy.viewBtn : copy.createBtn}
                </button>
              </div>
            )}
          </section>
        );
      })}

      {/* 5 Guidelines + Auto-Suspend & Appeals */}
      <section className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-[#0f172a] leading-snug break-words">
              {copy.guidelinesTitle}
            </h2>
          </div>
          {renderSpeakButton(
            'guidelines',
            `${copy.guidelinesTitle}. ${GUIDELINE_LABELS.map((g) => `${g.label}: ${g.description}`).join('. ')}. If all five guidelines receive active warnings or flags, the channel is automatically suspended and can appeal to ${APPEALS_EMAIL}.`
          )}
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">
          All 5 guidelines must remain green <strong>None</strong>. If <strong>all 5</strong>{' '}
          guidelines receive active warnings/flags, the system automatically suspends the channel;
          suspended creators can submit an appeal directly to{' '}
          <span className="font-sans font-medium text-[#0284c7] break-all">{APPEALS_EMAIL}</span>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {GUIDELINE_LABELS.map((item) => (
            <div
              key={item.key}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5"
            >
              <ShieldAlert className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0f172a]">{item.label}</p>
                <p className="text-xs text-slate-600 mt-0.5">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 10-Stage / 150-Badge System */}
      <section className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
              <Award className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#0f172a] leading-snug break-words">
                {copy.badgesTitle}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">{copy.badgesSub}</p>
            </div>
          </div>
          {renderSpeakButton(
            'badges',
            `${copy.badgesTitle}. ${copy.badgesSub}. ${BADGE_STAGES.map((s) => `Stage ${s.stage}: ${s.title}, ${s.count} badges, ${s.rangeLabel}`).join('. ')}.`
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {BADGE_STAGES.map((st) => (
            <div
              key={st.stage}
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            >
              <span className="font-semibold text-[#0f172a] truncate">
                Stage {st.stage}: {st.title}
              </span>
              <span className="font-sans font-medium text-slate-600 shrink-0 tabular-nums">
                {st.count} · {st.rangeLabel}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
