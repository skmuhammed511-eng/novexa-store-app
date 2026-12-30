import { useEffect, useState } from 'react';
import {
  Award,
  Bookmark,
  CheckCircle2,
  Compass,
  Globe,
  Heart,
  Layers,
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
import { AppSelectModal, SelectFieldTrigger } from './AppPickers';

interface TipSection {
  id: string;
  title: string;
  paragraphs: string[];
}

interface TipsCopy {
  heading: string;
  subheading: string;
  langLabel: string;
  listen: string;
  stop: string;
  visitorGroupLabel: string;
  creatorGroupLabel: string;
  visitorSections: TipSection[];
  creatorSections: TipSection[];
  guidelinesTitle: string;
  guidelinesLead: string;
  badgesTitle: string;
  badgesSub: string;
  createBtn: string;
  viewBtn: string;
}

const TIPS_TRANSLATIONS: Record<LanguageCode, TipsCopy> = {
  en: {
    heading: 'Guide & Help Center',
    subheading: 'Simple guide for Novexa Store visitors first, then channels and creators.',
    langLabel: 'Tips Language',
    listen: 'Listen',
    stop: 'Stop',
    visitorGroupLabel: 'For Visitors & Profiles',
    creatorGroupLabel: 'For Channels & Creators',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'How to Browse & Use Auto Play',
        paragraphs: [
          'Explore approved web apps and games across Store, Apps, and Games. Tap any card to view details, or press and hold a card for a quick preview.',
          'Tap Auto Play to launch apps instantly inside the viewer without installing anything. If a website blocks embedding, tap Open in New Tab inside the viewer bar.',
        ],
      },
      {
        id: 'save-star',
        title: 'How to Save & Star, Share & Rate Apps',
        paragraphs: [
          'Tap the Save bookmark button with the star icon on any app card or detail page to keep it in your Profile saved list. It turns green when saved, and you can tap it again anytime to remove it.',
          'Use the Share button to send an app link to friends, and tap 1 to 5 stars on the app detail page to rate releases honestly for everyone.',
        ],
      },
      {
        id: 'support',
        title: 'How to Support Channels, Join & Use LCC Tags',
        paragraphs: [
          'Every app displays a clickable LCC: @Handle tag below its name. Tap it to open the creator public channel, view their badges, or quickly copy the handle.',
          'Tap the pink SUPPORT button to follow and unlock any Unlisted apps shared for supporters (one support per user per channel). For monetized channels, you can also tap Join.',
        ],
      },
      {
        id: 'profile-explore',
        title: 'Search, Explore Links, Notifications & Safety',
        paragraphs: [
          'Use the top search icon to find apps or channels quickly, and tap the compass icon on the Store category strip to open official Novexa links.',
          'Your Profile tab holds your saved apps, account settings, and channel option. Tapping the Bell icon opens notifications and clears the red dot automatically. If you ever find a broken or unsafe link, tap Report inside the app detail page.',
        ],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: '1-Device-1-Channel Rule & Simple Setup',
        paragraphs: [
          'To keep creator spaces fair and authentic, each device can create at most one channel. Open the Menu Drawer or your Profile tab and tap Create a Channel to get started in three quick steps.',
        ],
      },
      {
        id: 'publishing-visibility',
        title: 'Publishing Apps: Categories & Visibility',
        paragraphs: [
          'Choose the best category (such as Tools, Games, Video Player, Music & Audio, Utility, Education, Social, Shopping, and more) from the single-line dropdown menu when publishing.',
          'Set app visibility anytime between Public (everyone can see it), Unlisted (only users who support your channel can see it), or Private (only you can see it; your own plays and usage time do not count toward monetization). You can edit name, logo, description, category, pricing, and visibility later — only the published link stays locked.',
        ],
      },
      {
        id: 'monetization',
        title: '4 Monetization Criteria (Lifetime 20 Hours)',
        paragraphs: [
          'Novexa Store tracks four lifetime requirements with zero expiry limits: 1) 300 Supporters, 2) 1,000 Unique User Auto Plays or 3,000 Total clicks, 3) 20 Hours (1,200 minutes) of lifetime App Usage Time, and 4) all 6 Community Guidelines showing green None.',
          'Once all four criteria turn green, Join Partner Program unlocks inside Creator Studio, and estimated earnings are shown in your channel country currency.',
        ],
      },
    ],
    guidelinesTitle: '6 Community Guidelines, Auto-Suspend & Appeals',
    guidelinesLead:
      'All 6 guidelines must remain green None. If all 6 receive active warnings or flags, the channel is automatically suspended and can appeal directly to',
    badgesTitle: '10-Stage, 150-Badge Verification System',
    badgesSub: '100 Supporters unlocks Badge #1 (Black Checkmark); 300+ unlocks Badges #2–#150 up to 3 Crore (30M).',
    createBtn: 'Create a Channel',
    viewBtn: 'View Channel',
  },
  bn: {
    heading: 'গাইড ও হেল্প সেন্টার',
    subheading: 'প্রথমে সাধারণ দর্শক ও প্রোফাইলের নিয়মাবলি, এবং শেষে চ্যানেল ও ক্রিয়েটর গাইড।',
    langLabel: 'টিপসের ভাষা',
    listen: 'শুনুন',
    stop: 'থামান',
    visitorGroupLabel: 'সাধারণ দর্শক ও প্রোফাইলের জন্য',
    creatorGroupLabel: 'চ্যানেল ও ক্রিয়েটরদের জন্য',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'অ্যাপ ব্রাউজ ও Auto Play ব্যবহারের নিয়ম',
        paragraphs: [
          'Store, Apps এবং Games ট্যাব থেকে যেকোনো অনুমোদিত ওয়েব অ্যাপ বা গেম ব্রাউজ করুন। বিস্তারিত দেখতে কার্ডে ট্যাপ করুন, অথবা দ্রুত প্রিভিউ দেখতে কার্ডে কিছুক্ষণ চেপে ধরে রাখুন।',
          'ইনস্টল ছাড়াই সরাসরি চালাতে Auto Play বাটনে ট্যাপ করুন। কোনো ওয়েবসাইট এম্বেড ব্লক করলে ভিউয়ার বার থেকে Open in New Tab ব্যবহার করুন।',
        ],
      },
      {
        id: 'save-star',
        title: 'Save & Star, শেয়ার ও রেটিং দেওয়ার নিয়ম',
        paragraphs: [
          'যেকোনো অ্যাপ কার্ড বা ডিটেইল পেজে তারকা (Star) যুক্ত সেভ বাটনে ট্যাপ করলে অ্যাপটি আপনার Profile-এর সেভ তালিকায় যুক্ত হবে। সেভ হলে আইকনটি সবুজ দেখাবে এবং আবার ট্যাপ করলে তালিকা থেকে বাদ যাবে।',
          'বন্ধুদের পাঠাতে Share বাটন ব্যবহার করুন এবং অ্যাপের মান জানাতে ডিটেইল পেজ থেকে ১ থেকে ৫ স্টার রেটিং দিন।',
        ],
      },
      {
        id: 'support',
        title: 'চ্যানেল সাপোর্ট, জয়েন ও LCC ট্যাগ ব্যবহার',
        paragraphs: [
          'প্রতিটি অ্যাপের নামের নিচে LCC: @Handle ট্যাগ থাকে। এতে ট্যাপ করে ক্রিয়েটরের পাবলিক চ্যানেলে যান, ব্যাজ দেখুন অথবা হ্যান্ডেলটি সহজে কপি করুন।',
          'গোলাপি SUPPORT বাটনে ট্যাপ করে চ্যানেলকে সাপোর্ট দিন এবং সাপোর্টারদের জন্য রাখা Unlisted অ্যাপগুলো দেখুন (প্রতি ইউজার প্রতি চ্যানেলে ১ বার)। মনিটাইজড চ্যানেলে চাইলে Join-ও করতে পারবেন।',
        ],
      },
      {
        id: 'profile-explore',
        title: 'সার্চ, এক্সপ্লোর লিংক, নোটিফিকেশন ও সেফটি',
        paragraphs: [
          'উপরের সার্চ আইকন দিয়ে দ্রুত অ্যাপ বা চ্যানেল খুঁজুন এবং Store ক্যাটাগরি বারের বাঁ পাশের কম্পাস আইকনে ট্যাপ করে অফিসিয়াল লিংকগুলো দেখুন।',
          'Profile ট্যাবে আপনার সেভ করা অ্যাপ ও অ্যাকাউন্ট সেটিংস পাবেন। ঘণ্টার (Bell) আইকনে ট্যাপ করলে নোটিফিকেশন খুলবে এবং লাল ডটটি চলে যাবে। কোনো লিংক খারাপ মনে হলে ডিটেইল পেজ থেকে Report করুন।',
        ],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: 'প্রতি ডিভাইসে ১টি চ্যানেল নিয়ম',
        paragraphs: [
          'প্ল্যাটফর্মের মান বজায় রাখতে একটি ডিভাইস থেকে সর্বোচ্চ ১টি চ্যানেলই তৈরি করা যায়। মেনু ড্রয়ার বা Profile ট্যাব থেকে Create a Channel বাটনে ট্যাপ করে ৩টি সহজ ধাপে চ্যানেল তৈরি করুন।',
        ],
      },
      {
        id: 'publishing-visibility',
        title: 'অ্যাপ পাবলিশ: ক্যাটাগরি ও ভিজিবিলিটি নিয়ম',
        paragraphs: [
          'পাবলিশ করার সময় ড্রপডাউন তালিকা থেকে সঠিক ক্যাটাগরি (Tools, Games, Video Player, Music & Audio, Utility, Education, Social, Shopping ইত্যাদি) বেছে নিন।',
          'ভিজিবিলিটি ড্রপডাউন থেকে Public (সবার জন্য), Unlisted (শুধু আপনার চ্যানেল সাপোর্টারদের জন্য) বা Private (শুধু নিজের জন্য; নিজের খেলা বা ব্যবহারের সময় মনিটাইজেশনে যুক্ত হয় না) বেছে নিন। পরে নাম, লোগো, বিবরণ, ক্যাটাগরি, ফ্রি/পেইড ও ভিজিবিলিটি এডিট করা গেলেও মূল লিংকটি পরিবর্তন করা যায় না।',
        ],
      },
      {
        id: 'monetization',
        title: '৪টি মনিটাইজেশন শর্ত (লাইফটাইম ২০ ঘণ্টা)',
        paragraphs: [
          'কোনো সময়ের সীমা ছাড়াই লাইফটাইম ৪টি শর্ত পূরণ হলে মনিটাইজেশন চালু হয়: ১) ৩০০ সাপোর্টার, ২) ১,০০০ ইউনিক ইউজার বা ৩,০০০ মোট Auto Play, ৩) ২০ ঘণ্টা (১,২০০ মিনিট) অ্যাপ ব্যবহারের সময় এবং ৪) ৬টি কমিউনিটি গাইডলাইন সবুজ None থাকা।',
          'সব শর্ত পূরণ হলেই Creator Studio-তে Join Partner Program বাটনটি আনলক হবে এবং আপনার চ্যানেলের দেশের মুদ্রায় (যেমন ভারতের জন্য ₹, বাংলাদেশের জন্য ৳, আমেরিকার জন্য $) আনুমানিক আয় দেখা যাবে।',
        ],
      },
    ],
    guidelinesTitle: '৬টি কমিউনিটি গাইডলাইন, অটো-সাসপেন্ড ও আপিল',
    guidelinesLead:
      '৬টি গাইডলাইন সবসময় সবুজ None থাকতে হবে। ৬টিতেই ওয়ার্নিং বা ফ্ল্যাগ এলে চ্যানেল স্বয়ংক্রিয়ভাবে সাসপেন্ড হবে এবং আপিল করা যাবে এই ইমেইলে:',
    badgesTitle: '১০ ধাপের ১৫০টি ভেরিফিকেশন ব্যাজ সিস্টেম',
    badgesSub: '১০০ সাপোর্টারে ব্যাজ #১ (কালো টিক); ৩০০+ সাপোর্টারে ব্যাজ #২ থেকে #১৫০ (৩ কোটি পর্যন্ত)।',
    createBtn: 'চ্যানেল তৈরি করুন',
    viewBtn: 'চ্যানেল দেখুন',
  },
  hi: {
    heading: 'गाइड और सहायता केंद्र',
    subheading: 'पहले दर्शकों और प्रोफ़ाइल के टिप्स, और अंत में चैनल व क्रिएटर गाइड।',
    langLabel: 'टिप्स भाषा',
    listen: 'सुनें',
    stop: 'रोकें',
    visitorGroupLabel: 'दर्शकों और प्रोफ़ाइल के लिए',
    creatorGroupLabel: 'चैनल और क्रिएटर्स के लिए',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'ब्राउज़ करें और Auto Play उपयोग करें',
        paragraphs: [
          'Store, Apps और Games में स्वीकृत वेब ऐप्स और गेम्स देखें। विवरण के लिए टैप करें या त्वरित प्रीव्यू के लिए कार्ड को दबाकर रखें।',
          'बिना कुछ इंस्टॉल किए तुरंत चलाने के लिए Auto Play दबाएँ। यदि कोई साइट एम्बेडिंग ब्लॉक करे तो Open in New Tab का उपयोग करें।',
        ],
      },
      {
        id: 'save-star',
        title: 'Save & Star, शेयर और रेटिंग कैसे दें',
        paragraphs: [
          'किसी भी ऐप कार्ड या डिटेल पेज पर स्टार वाले सेव बटन को दबाएँ। सेव होने पर यह हरा हो जाता है और Profile की सेव सूची में जुड़ जाता है।',
          'दोस्तों को भेजने के लिए Share बटन और 1 से 5 स्टार रेटिंग के लिए डिटेल पेज उपयोग करें।',
        ],
      },
      {
        id: 'support',
        title: 'चैनल सपोर्ट, जॉइन और LCC टैग',
        paragraphs: [
          'हर ऐप के नीचे क्लिक करने योग्य LCC: @Handle टैग दिखता है। क्रिएटर का पब्लिक चैनल देखने और गुलाबी SUPPORT बटन दबाने के लिए टैप करें।',
          'सपोर्ट करने से Unlisted ऐप्स खुल जाते हैं। मोनेटाइज़्ड चैनल पर आप Join भी कर सकते हैं।',
        ],
      },
      {
        id: 'profile-explore',
        title: 'खोज, एक्सप्लोर लिंक, सूचनाएं और सुरक्षा',
        paragraphs: [
          'ऊपर के सर्च आइकन से ऐप्स/चैनल खोजें और कंपास आइकन से आधिकारिक Novexa लिंक देखें।',
          'घंटी (Bell) आइकन दबाने पर लाल डॉट हट जाता है। कोई भी असुरक्षित लिंक मिलने पर Report करें।',
        ],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: '1-डिवाइस-1-चैनल नियम',
        paragraphs: [
          'प्रत्येक डिवाइस केवल 1 चैनल बना सकता है। मेनू या Profile से Create a Channel चुनकर 3 आसान चरणों में शुरुआत करें।',
        ],
      },
      {
        id: 'publishing-visibility',
        title: 'ऐप पब्लिश: कैटेगरी और विज़िबिलिटी',
        paragraphs: [
          'पब्लिश करते समय सिंगल-लाइन ड्रॉपडाउन से सही कैटेगरी चुनें और विज़िबिलिटी में Public, Unlisted (केवल सपोर्टर्स के लिए), या Private (केवल आपके लिए) सेट करें।',
          'पब्लिश होने के बाद नाम, लोगो, विवरण, कैटेगरी, प्राइसिंग और विज़िबिलिटी बदली जा सकती है — लेकिन लिंक लॉक रहता है।',
        ],
      },
      {
        id: 'monetization',
        title: '4 मोनेटाइज़ेशन नियम (लाइफ़टाइम 20 घंटे)',
        paragraphs: [
          'बिना समय-सीमा के 4 नियम: 1) 300 सपोर्टर्स, 2) 1,000 यूनिक या 3,000 कुल Auto Play, 3) 20 घंटे उपयोग समय, 4) सभी 6 गाइडलाइन्स हरा None हों।',
          'नियम पूरे होते ही Join Partner Program अनलॉक होता है और अनुमानित कमाई आपके देश की मुद्रा में दिखती है।',
        ],
      },
    ],
    guidelinesTitle: '6 कम्युनिटी गाइडलाइन्स, ऑटो-सस्पेंड और अपील',
    guidelinesLead: 'सभी 6 नियम हरे None होने चाहिए। सभी 6 में फ्लैग आने पर चैनल स्वतः सस्पेंड हो जाता है; अपील भेजें:',
    badgesTitle: '10-स्टेज, 150-बैज वेरिफिकेशन सिस्टम',
    badgesSub: '100 सपोर्टर्स पर बैज #1; 300+ सपोर्टर्स पर बैज #2–#150 (3 करोड़ तक)।',
    createBtn: 'चैनल बनाएं',
    viewBtn: 'चैनल देखें',
  },
  ta: {
    heading: 'வழிகாட்டி & உதவி மையம்',
    subheading: 'முதலில் பார்வையாளர் குறிப்புகள், இறுதியில் சேனல் மற்றும் படைப்பாளர் வழிகாட்டி.',
    langLabel: 'டிப்ஸ் மொழி',
    listen: 'கேள்',
    stop: 'நிறுத்து',
    visitorGroupLabel: 'பார்வையாளர்கள் & சுயவிவரத்திற்கு',
    creatorGroupLabel: 'சேனல்கள் & படைப்பாளர்களுக்கு',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'ஆப்ஸ் பார்க்க & Auto Play பயன்படுத்த',
        paragraphs: [
          'Store, Apps, Games ஆகியவற்றில் அங்கீகரிக்கப்பட்ட ஆப்ஸ்களைப் பாருங்கள். நிறுவாமல் இயக்க Auto Play பொத்தானைத் தட்டவும்.',
        ],
      },
      {
        id: 'save-star',
        title: 'Save & Star, பகிர்வு & மதிப்பீடு',
        paragraphs: [
          'நட்சத்திரக் குறியுடன் உள்ள Save பொத்தானைத் தட்டி Profile சேமிப்புப் பட்டியலில் சேர்க்கவும். Share மூலம் பகிரலாம் மற்றும் 1–5 நட்சத்திரம் வழங்கலாம்.',
        ],
      },
      {
        id: 'support',
        title: 'சேனல் ஆதரவு & LCC குறிச்சொல்',
        paragraphs: [
          'LCC: @Handle தட்டி பொது சேனலுக்குச் சென்று SUPPORT பொத்தானை அழுத்தினால் Unlisted ஆப்ஸ்களும் திறக்கும்.',
        ],
      },
      {
        id: 'profile-explore',
        title: 'தேடல், இணைப்புகள் & பாதுகாப்பு',
        paragraphs: [
          'மேல் தேடல் மற்றும் திசைகாட்டி (Explore) மூலம் அதிகாரப்பூர்வ இணைப்புகளைப் பாருங்கள். பாதுகாப்பற்ற ஆப்ஸை Report செய்யுங்கள்.',
        ],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: '1 சாதனம் - 1 சேனல் விதி',
        paragraphs: ['ஒவ்வொரு சாதனமும் 1 சேனல் மட்டுமே உருவாக்க முடியும். Create a Channel மூலம் 3 படிகளில் தொடங்கவும்.'],
      },
      {
        id: 'publishing-visibility',
        title: 'பிரிவுகள் & Public / Unlisted / Private',
        paragraphs: ['வகை மற்றும் பார்வை நிலையை (Public, Unlisted, Private) கீழ்விரி பட்டியலிலிருந்து தேர்ந்தெடுக்கவும். வெளியிட்ட இணைப்பு மட்டும் மாற்ற முடியாது.'],
      },
      {
        id: 'monetization',
        title: '4 வருமான விதிகள் (வாழ்நாள் 20 மணி நேரம்)',
        paragraphs: ['300 ஆதரவாளர்கள், 1,000 தனிப்பட்ட/3,000 மொத்த Auto Play, 20 மணி நேரம் மற்றும் 6 சமூக விதிகள் None.'],
      },
    ],
    guidelinesTitle: '6 சமூக விதிகள் & மேல்முறையீடு',
    guidelinesLead: '6 விதிகளும் பச்சை None நிலையில் இருக்க வேண்டும். இடைநீக்கம் ஏற்பட்டால் மேல்முறையீடு செய்யவும்:',
    badgesTitle: '10-நிலை, 150-பேட்ஜ் சரிபார்ப்பு அமைப்பு',
    badgesSub: '100 ஆதரவாளர்களில் பேட்ஜ் #1; 300+ முதல் #2–#150 (3 கோடி வரை).',
    createBtn: 'சேனல் உருவாக்கு',
    viewBtn: 'சேனலைப் பார்',
  },
  te: {
    heading: 'గైడ్ & సహాయ కేంద్రం',
    subheading: 'ముందుగా సందర్శకుల చిట్కాలు, చివర్లో ఛానెల్ మరియు క్రియేటర్ గైడ్.',
    langLabel: 'టిప్స్ భాష',
    listen: 'వినండి',
    stop: 'ఆపండి',
    visitorGroupLabel: 'సందర్శకులు & ప్రొఫైల్ కోసం',
    creatorGroupLabel: 'ఛానెల్స్ & క్రియేటర్ల కోసం',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'బ్రౌజింగ్ & Auto Play ఉపయోగం',
        paragraphs: ['Store, Apps, Games లో ఆమోదించబడిన యాప్స్ చూడండి. ఇన్‌స్టాల్ లేకుండానే Auto Play తో తెరవండి.'],
      },
      {
        id: 'save-star',
        title: 'Save & Star, షేర్ & రేటింగ్',
        paragraphs: ['స్టార్ ఉన్న Save ఐకాన్ నొక్కి Profile లో సేవ్ చేయండి. Share తో పంచుకుని 1–5 స్టార్ రేటింగ్ ఇవ్వండి.'],
      },
      {
        id: 'support',
        title: 'ఛానెల్ సపోర్ట్ & LCC ట్యాగ్',
        paragraphs: ['LCC: @Handle నొక్కి పబ్లిక్ ఛానెల్‌లో SUPPORT చేస్తే Unlisted యాప్స్ కూడా కనిపిస్తాయి.'],
      },
      {
        id: 'profile-explore',
        title: 'సెర్చ్, లింకులు & రిపోర్ట్',
        paragraphs: ['కంపాస్ ఐకాన్‌తో అధికారిక లింకులు చూడండి. ఏదైనా సమస్య ఉంటే Report చేయండి.'],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: '1-డివైస్-1-ఛానెల్ నియమం',
        paragraphs: ['ఒక డివైస్‌లో 1 ఛానెల్ మాత్రమే సృష్టించగలరు. Create a Channel ద్వారా 3 దశల్లో ప్రారంభించండి.'],
      },
      {
        id: 'publishing-visibility',
        title: 'కేటగిరీ & Public / Unlisted / Private',
        paragraphs: ['డ్రాప్‌డౌన్ నుండి కేటగిరీ మరియు విజిబిలిటీ ఎంచుకోండి. పబ్లిష్ చేసిన లింక్ మాత్రమే మార్చలేరు.'],
      },
      {
        id: 'monetization',
        title: '4 మానిటైజేషన్ నియమాలు (జీవితకాలం 20 గంటలు)',
        paragraphs: ['300 సపోర్టర్లు, 1,000 ప్రత్యేక/3,000 మొత్తం Auto Play, 20 గంటలు మరియు 6 నియమాలు ఆకుపచ్చ None.'],
      },
    ],
    guidelinesTitle: '6 కమ్యూనిటీ మార్గదర్శకాలు & అప్పీల్',
    guidelinesLead: 'అన్ని 6 మార్గదర్శకాలు ఆకుపచ్చ None గా ఉండాలి. సస్పెండ్ అయితే అప్పీల్ పంపండి:',
    badgesTitle: '10-దశలు, 150-బ్యాడ్జ్ వెరిఫికేషన్ సిస్టమ్',
    badgesSub: '100 సపోర్టర్లలో బ్యాడ్జ్ #1; 300+ నుండి #2–#150 (3 కోట్ల వరకు).',
    createBtn: 'ఛానెల్ సృష్టించండి',
    viewBtn: 'ఛానెల్ చూడండి',
  },
  mr: {
    heading: 'मार्गदर्शक व मदत केंद्र',
    subheading: 'प्रथम वापरकर्ते व प्रोफाईल टिप्स, शेवटी चॅनेल व क्रिएटर मार्गदर्शक.',
    langLabel: 'टिप्स भाषा',
    listen: 'ऐका',
    stop: 'थांबवा',
    visitorGroupLabel: 'वापरकर्ते आणि प्रोफाईलसाठी',
    creatorGroupLabel: 'चॅनेल आणि क्रिएटर्ससाठी',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'अ‍ॅप्स पहा आणि Auto Play वापरा',
        paragraphs: ['Store, Apps व Games मधून इन्स्टॉल न करता Auto Play द्वारे लगेच अ‍ॅप्स चालवा.'],
      },
      {
        id: 'save-star',
        title: 'Save & Star, शेअर व रेटिंग',
        paragraphs: ['स्टार असलेल्या Save बटणावर टॅप करून Profile मध्ये सेव्ह करा. Share आणि 1–5 स्टार रेटिंग वापरा.'],
      },
      {
        id: 'support',
        title: 'चॅनेल सपोर्ट आणि LCC टॅग',
        paragraphs: ['LCC: @Handle वर टॅप करून SUPPORT दाबा व Unlisted अ‍ॅप्स अनलॉक करा.'],
      },
      {
        id: 'profile-explore',
        title: 'शोध, अधिकृत लिंक आणि सुरक्षा',
        paragraphs: ['कंपास आयकॉनवरून अधिकृत लिंक पहा आणि संशयास्पद अ‍ॅप Report करा.'],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: '१-डिव्हाइस-१-चॅनेल नियम',
        paragraphs: ['प्रत्येक डिव्हाइसवर कमाल १ चॅनेल तयार करता येते. Create a Channel वर टॅप करा.'],
      },
      {
        id: 'publishing-visibility',
        title: 'कॅटेगरी व Public / Unlisted / Private',
        paragraphs: ['ड्रॉपडाऊनमधून कॅटेगरी व व्हिजिबिलिटी निवडा. प्रकाशित लिंक बदलता येत नाही.'],
      },
      {
        id: 'monetization',
        title: '४ मोनेटायझेशन अटी (आजीवन २० तास)',
        paragraphs: ['३०० सपोर्टर्स, १,००० युनिक/३,००० एकूण Auto Play, २० तास आणि सर्व ६ नियम हिरवे None.'],
      },
    ],
    guidelinesTitle: '६ कम्युनिटी नियम आणि अपील',
    guidelinesLead: 'सर्व ६ नियम हिरवे None असले पाहिजेत. निलंबन झाल्यास अपील पाठवा:',
    badgesTitle: '१०-टप्प्यांची १५०-बॅज व्हेरिफिकेशन प्रणाली',
    badgesSub: '१०० सपोर्टर्सवर बॅज #१; ३००+ वर #२–#१५० (३ कोटींपर्यंत).',
    createBtn: 'चॅनेल तयार करा',
    viewBtn: 'चॅनेल पहा',
  },
  gu: {
    heading: 'માર્ગદર્શિકા અને સહાય કેન્દ્ર',
    subheading: 'પહેલા મુલાકાતીઓ અને પ્રોફાઇલ ટિપ્સ, અંતે ચેનલ અને ક્રિએટર ગાઇડ.',
    langLabel: 'ટિપ્સ ભાષા',
    listen: 'સાંભળો',
    stop: 'રોકો',
    visitorGroupLabel: 'મુલાકાતીઓ અને પ્રોફાઇલ માટે',
    creatorGroupLabel: 'ચેનલ અને ક્રિએટર્સ માટે',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'એપ્સ જુઓ અને Auto Play વાપરો',
        paragraphs: ['Store, Apps અને Games માંથી ઇન્સ્ટોલ કર્યા વિના Auto Play થી તરત એપ્સ ચલાવો.'],
      },
      {
        id: 'save-star',
        title: 'Save & Star, શેર અને રેટિંગ',
        paragraphs: ['સ્ટારવાળા Save બટન પર ટેપ કરી Profile માં સેવ કરો. Share અને 1–5 સ્ટાર રેટિંગ આપો.'],
      },
      {
        id: 'support',
        title: 'ચેનલ સપોર્ટ અને LCC ટેગ',
        paragraphs: ['LCC: @Handle પર ટેપ કરી SUPPORT દબાવવાથી Unlisted એપ્સ પણ ખુલે છે.'],
      },
      {
        id: 'profile-explore',
        title: 'શોધ, સત્તાવાર લિંક્સ અને સુરક્ષા',
        paragraphs: ['કંપાસ આઇકનથી લિંક્સ જુઓ અને અસુરક્ષિત એપને Report કરો.'],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: '૧-ડિવાઇસ-૧-ચેનલ નિયમ',
        paragraphs: ['દરેક ડિવાઇસ વધુમાં વધુ ૧ ચેનલ બનાવી શકે છે. Create a Channel થી શરૂ કરો.'],
      },
      {
        id: 'publishing-visibility',
        title: 'કેટેગરી અને Public / Unlisted / Private',
        paragraphs: ['ડ્રોપડાઉનથી કેટેગરી અને વિઝિબિલિટી પસંદ કરો. પ્રકાશિત લિંક બદલી શકાતી નથી.'],
      },
      {
        id: 'monetization',
        title: '૪ મોનેટાઇઝેશન શરતો (લાઇફટાઇમ ૨૦ કલાક)',
        paragraphs: ['૩૦૦ સપોર્ટર્સ, ૧,૦૦૦ યુનિક/૩,૦૦૦ કુલ Auto Play, ૨૦ કલાક અને ૬ નિયમો લીલા None.'],
      },
    ],
    guidelinesTitle: '૬ કોમ્યુનિટી નિયમો અને અપીલ',
    guidelinesLead: 'બધા ૬ નિયમો લીલા None હોવા જોઈએ. સસ્પેન્ડ થાય તો અપીલ કરો:',
    badgesTitle: '૧૦-તબક્કાની ૧૫૦-બેજ વેરિફિકેશન સિસ્ટમ',
    badgesSub: '૧૦૦ સપોર્ટર્સ પર બેજ #૧; ૩૦૦+ પર #૨–#૧૫૦ (૩ કરોડ સુધી).',
    createBtn: 'ચેનલ બનાવો',
    viewBtn: 'ચેનલ જુઓ',
  },
  kn: {
    heading: 'ಮಾರ್ಗದರ್ಶಿ ಮತ್ತು ಸಹಾಯ ಕೇಂದ್ರ',
    subheading: 'ಮೊದಲು ಸಂದರ್ಶಕರ ಮತ್ತು ಪ್ರೊಫೈಲ್ ಟಿಪ್ಸ್, ಕೊನೆಯಲ್ಲಿ ಚಾನೆಲ್ ಮಾರ್ಗದರ್ಶಿ.',
    langLabel: 'ಟಿಪ್ಸ್ ಭಾಷೆ',
    listen: 'ಕೇಳಿ',
    stop: 'ನಿಲ್ಲಿಸಿ',
    visitorGroupLabel: 'ಸಂದರ್ಶಕರು ಮತ್ತು ಪ್ರೊಫೈಲ್‌ಗಾಗಿ',
    creatorGroupLabel: 'ಚಾನೆಲ್ ಮತ್ತು ಕ್ರಿಯೇಟರ್‌ಗಳಿಗಾಗಿ',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'ಆ್ಯಪ್‌ಗಳನ್ನು ನೋಡಿ & Auto Play ಬಳಸಿ',
        paragraphs: ['Store, Apps ಮತ್ತು Games ನಲ್ಲಿ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡದೆ Auto Play ಮೂಲಕ ತಕ್ಷಣ ತೆರೆಯಿರಿ.'],
      },
      {
        id: 'save-star',
        title: 'Save & Star, ಹಂಚಿಕೆ & ರೇಟಿಂಗ್',
        paragraphs: ['ಸ್ಟಾರ್ ಇರುವ Save ಬಟನ್ ಒತ್ತಿ Profile ನಲ್ಲಿ ಉಳಿಸಿ. Share ಮತ್ತು 1–5 ಸ್ಟಾರ್ ರೇಟಿಂಗ್ ನೀಡಿ.'],
      },
      {
        id: 'support',
        title: 'ಚಾನೆಲ್ ಬೆಂಬಲ & LCC ಟ್ಯಾಗ್',
        paragraphs: ['LCC: @Handle ಟ್ಯಾಪ್ ಮಾಡಿ SUPPORT ಒತ್ತಿದರೆ Unlisted ಆ್ಯಪ್‌ಗಳೂ ಕಾಣಿಸುತ್ತವೆ.'],
      },
      {
        id: 'profile-explore',
        title: 'ಹುಡುಕಾಟ, ಲಿಂಕ್‌ಗಳು & ಸುರಕ್ಷತೆ',
        paragraphs: ['ದಿಕ್ಸೂಚಿ ಐಕಾನ್‌ನಿಂದ ಅಧಿಕೃತ ಲಿಂಕ್ ನೋಡಿ ಮತ್ತು ಸಮಸ್ಯೆಯಿದ್ದರೆ Report ಮಾಡಿ.'],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: '1-ಸಾಧನ-1-ಚಾನೆಲ್ ನಿಯಮ',
        paragraphs: ['ಪ್ರತಿ ಸಾಧನದಿಂದ 1 ಚಾನೆಲ್ ಮಾತ್ರ ರಚಿಸಬಹುದು. Create a Channel ಮೂಲಕ ಪ್ರಾರಂಭಿಸಿ.'],
      },
      {
        id: 'publishing-visibility',
        title: 'ವರ್ಗ & Public / Unlisted / Private',
        paragraphs: ['ಡ್ರಾಪ್‌ಡೌನ್‌ನಿಂದ ವರ್ಗ ಮತ್ತು ಗೋಚರತೆಯನ್ನು ಆರಿಸಿ. ಪ್ರಕಟಿಸಿದ ಲಿಂಕ್ ಬದಲಾಗುವುದಿಲ್ಲ.'],
      },
      {
        id: 'monetization',
        title: '4 ಹಣಗಳಿಕೆ ನಿಯಮಗಳು (ಜೀವಮಾನ 20 ಗಂಟೆಗಳು)',
        paragraphs: ['300 ಬೆಂಬಲಿಗರು, 1,000 ಅನನ್ಯ/3,000 ಒಟ್ಟು Auto Play, 20 ಗಂಟೆಗಳು ಮತ್ತು 6 ನಿಯಮಗಳು None.'],
      },
    ],
    guidelinesTitle: '6 ಸಮುದಾಯ ನಿಯಮಗಳು & ಮೇಲ್ಮನವಿ',
    guidelinesLead: 'ಎಲ್ಲಾ 6 ನಿಯಮಗಳು ಹಸಿರು None ಆಗಿರಬೇಕು. ಅಮಾನತಾದರೆ ಮೇಲ್ಮನವಿ ಸಲ್ಲಿಸಿ:',
    badgesTitle: '10-ಹಂತದ, 150-ಬ್ಯಾಡ್ಜ್ ಪರಿಶೀಲನಾ ವ್ಯವಸ್ಥೆ',
    badgesSub: '100 ಬೆಂಬಲಿಗರಲ್ಲಿ ಬ್ಯಾಡ್ಜ್ #1; 300+ ರಿಂದ #2–#150 (3 ಕೋಟಿವರೆಗೆ).',
    createBtn: 'ಚಾನೆಲ್ ರಚಿಸಿ',
    viewBtn: 'ಚಾನೆಲ್ ನೋಡಿ',
  },
  ml: {
    heading: 'ഗൈഡും സഹായ കേന്ദ്രവും',
    subheading: 'ആദ്യം സന്ദർശകർക്കുള്ള നിർദ്ദേശങ്ങൾ, അവസാനം ചാനൽ & ക്രിയേറ്റർ ഗൈഡ്.',
    langLabel: 'ടിപ്സ് ഭാഷ',
    listen: 'കേൾക്കുക',
    stop: 'നിർത്തുക',
    visitorGroupLabel: 'സന്ദർശകർക്കും പ്രൊഫൈലിനും',
    creatorGroupLabel: 'ചാനലുകൾക്കും ക്രിയേറ്റർമാർക്കും',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'ആപ്പുകൾ കാണാനും Auto Play ഉപയോഗിക്കാനും',
        paragraphs: ['Store, Apps, Games എന്നിവയിൽ ഇൻസ്റ്റാൾ ചെയ്യാതെ Auto Play വഴി നേരിട്ട് പ്രവർത്തിപ്പിക്കുക.'],
      },
      {
        id: 'save-star',
        title: 'Save & Star, ഷെയർ & റേറ്റിംഗ്',
        paragraphs: ['സ്റ്റാറുള്ള Save ബട്ടൺ ടാപ്പ് ചെയ്ത് Profile-ൽ സൂക്ഷിക്കുക. Share ചെയ്ത് 1–5 സ്റ്റാർ റേറ്റിംഗ് നൽകുക.'],
      },
      {
        id: 'support',
        title: 'ചാനൽ പിന്തുണ & LCC ടാഗ്',
        paragraphs: ['LCC: @Handle ടാപ്പ് ചെയ്ത് SUPPORT നൽകിയാൽ Unlisted ആപ്പുകളും കാണാം.'],
      },
      {
        id: 'profile-explore',
        title: 'തിരയൽ, ലിങ്കുകൾ & സുരക്ഷ',
        paragraphs: ['കോമ്പസ് ഐക്കൺ വഴി ഔദ്യോഗിക ലിങ്കുകൾ കാണുക. അപകടകരമായ ആപ്പുകൾ Report ചെയ്യുക.'],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: '1-ഡിവൈസ്-1-ചാനൽ നിയമം',
        paragraphs: ['ഓരോ ഉപകരണത്തിനും 1 ചാനൽ മാത്രമേ തുടങ്ങാൻ കഴിയൂ. Create a Channel വഴി ആരംഭിക്കുക.'],
      },
      {
        id: 'publishing-visibility',
        title: 'വിഭാഗം & Public / Unlisted / Private',
        paragraphs: ['ഡ്രോപ്പ്ഡൗണിൽ നിന്ന് വിഭാഗവും ദൃശ്യപരതയും തിരഞ്ഞെടുക്കുക. ലിങ്ക് മാറ്റാനാകില്ല.'],
      },
      {
        id: 'monetization',
        title: '4 മോണിറ്റൈസേഷൻ നിയമങ്ങൾ (20 മണിക്കൂർ)',
        paragraphs: ['300 സപ്പോർട്ടർമാർ, 1,000 യുണീക്ക്/3,000 ആകെ Auto Play, 20 മണിക്കൂർ, 6 നിയമങ്ങൾ None.'],
      },
    ],
    guidelinesTitle: '6 കമ്മ്യൂണിറ്റി നിയമങ്ങൾ & അപ്പീൽ',
    guidelinesLead: 'എല്ലാ 6 നിയമങ്ങളും പച്ച None ആയിരിക്കണം. സസ്പെൻഡ് ചെയ്താൽ അപ്പീൽ നൽകുക:',
    badgesTitle: '10-ഘട്ടം, 150-ബാഡ്ജ് വെരിഫിക്കേഷൻ സിസ്റ്റം',
    badgesSub: '100 സപ്പോർട്ടർമാരിൽ ബാഡ്ജ് #1; 300+ മുതൽ #2–#150 (3 കോടി വരെ).',
    createBtn: 'ചാനൽ തുടങ്ങുക',
    viewBtn: 'ചാനൽ കാണുക',
  },
  es: {
    heading: 'Guía y Centro de Ayuda',
    subheading: 'Primero consejos para visitantes y perfiles; al final la guía de canales y creadores.',
    langLabel: 'Idioma de consejos',
    listen: 'Escuchar',
    stop: 'Detener',
    visitorGroupLabel: 'Para visitantes y perfiles',
    creatorGroupLabel: 'Para canales y creadores',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'Cómo explorar y usar Auto Play',
        paragraphs: [
          'Explora apps web y juegos aprobados en Tienda, Apps y Juegos. Mantén pulsada una tarjeta para una vista previa rápida.',
          'Pulsa Auto Play para abrir cualquier app sin instalar nada. Si un sitio bloquea el visor, usa Abrir en nueva pestaña.',
        ],
      },
      {
        id: 'save-star',
        title: 'Cómo guardar con estrella, compartir y calificar',
        paragraphs: [
          'Pulsa el botón Guardar con estrella para añadir cualquier app a tu Perfil. Se pondrá verde al guardarla.',
          'Usa Compartir para enviar el enlace y califica de 1 a 5 estrellas en la página de detalles.',
        ],
      },
      {
        id: 'support',
        title: 'Apoyo a canales, Unirse y etiquetas LCC',
        paragraphs: [
          'Toca LCC: @Handle para abrir el canal público, apoyar con el botón rosa SUPPORT y desbloquear apps Unlisted.',
        ],
      },
      {
        id: 'profile-explore',
        title: 'Búsqueda, enlaces oficiales y seguridad',
        paragraphs: [
          'Usa la lupa para buscar y la brújula para abrir enlaces oficiales. Toca la campana para limpiar el punto rojo y usa Reportar ante enlaces inseguros.',
        ],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: 'Regla de 1 canal por dispositivo',
        paragraphs: ['Cada dispositivo puede crear como máximo un canal mediante Crear un canal en tres pasos rápidos.'],
      },
      {
        id: 'publishing-visibility',
        title: 'Publicar: categorías y visibilidad',
        paragraphs: ['Elige la categoría y la visibilidad (Public, Unlisted o Private) desde menús desplegables limpios. El enlace publicado no se puede cambiar.'],
      },
      {
        id: 'monetization',
        title: '4 criterios de monetización (20 horas de por vida)',
        paragraphs: ['300 seguidores, 1.000 únicos o 3.000 Auto Play totales, 20 horas de uso y las 6 normas en verde None. Las ganancias se muestran en la moneda de tu país.'],
      },
    ],
    guidelinesTitle: '6 normas comunitarias, suspensión automática y apelaciones',
    guidelinesLead: 'Las 6 normas deben permanecer en verde None. Si todas se activan, el canal se suspende y puede apelar a:',
    badgesTitle: 'Sistema de verificación de 10 etapas y 150 insignias',
    badgesSub: '100 seguidores desbloquean la insignia #1; 300+ desbloquean de #2 a #150 (hasta 30M).',
    createBtn: 'Crear un canal',
    viewBtn: 'Ver canal',
  },
  fr: {
    heading: "Guide et Centre d'aide",
    subheading: "D'abord des astuces pour les visiteurs et profils, puis le guide des chaînes et créateurs.",
    langLabel: 'Langue des astuces',
    listen: 'Écouter',
    stop: 'Arrêter',
    visitorGroupLabel: 'Pour les visiteurs et profils',
    creatorGroupLabel: 'Pour les chaînes et créateurs',
    visitorSections: [
      {
        id: 'autoplay',
        title: 'Parcourir et utiliser Auto Play',
        paragraphs: [
          'Explorez les apps web et jeux approuvés. Maintenez une carte appuyée pour un aperçu rapide.',
          "Appuyez sur Auto Play pour lancer l'app sans rien installer. Utilisez Ouvrir dans un nouvel onglet si un site bloque l'intégration.",
        ],
      },
      {
        id: 'save-star',
        title: 'Enregistrer avec étoile, partager et noter',
        paragraphs: [
          'Touchez le bouton Enregistrer avec étoile pour garder une app dans votre Profil. Il devient vert une fois enregistré.',
          'Utilisez Partager et donnez une note de 1 à 5 étoiles sur la page de détails.',
        ],
      },
      {
        id: 'support',
        title: 'Soutenir une chaîne et balises LCC',
        paragraphs: [
          'Touchez LCC: @Handle pour ouvrir la chaîne publique, appuyer sur SUPPORT et accéder aux apps Unlisted.',
        ],
      },
      {
        id: 'profile-explore',
        title: 'Recherche, liens officiels et sécurité',
        paragraphs: [
          'Utilisez la boussole pour les liens officiels, la cloche pour effacer le point rouge et Signaler en cas de lien dangereux.',
        ],
      },
    ],
    creatorSections: [
      {
        id: 'device-rule',
        title: 'Règle 1 appareil = 1 chaîne',
        paragraphs: ['Chaque appareil peut créer au maximum une chaîne en 3 étapes via Créer une chaîne.'],
      },
      {
        id: 'publishing-visibility',
        title: 'Publication : catégories et visibilité',
        paragraphs: ['Choisissez catégorie et visibilité (Public, Unlisted ou Private) dans les listes déroulantes. Le lien publié reste verrouillé.'],
      },
      {
        id: 'monetization',
        title: '4 critères de monétisation (20 heures à vie)',
        paragraphs: ['300 soutiens, 1 000 uniques ou 3 000 Auto Play, 20 heures d’utilisation et 6 règles en vert None. Les gains s’affichent dans la devise du pays.'],
      },
    ],
    guidelinesTitle: '6 règles communautaires, suspension auto et appels',
    guidelinesLead: 'Les 6 règles doivent rester en vert None. En cas de suspension, envoyez un appel à :',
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

const SECTION_ICONS: Record<string, typeof Play> = {
  autoplay: Play,
  'save-star': Bookmark,
  support: Heart,
  'profile-explore': Compass,
  'device-rule': Smartphone,
  'publishing-visibility': Layers,
  monetization: TrendingUp,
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
  const [tipsLang, setTipsLang] = useState<LanguageCode>(language || 'en');
  const [langPickerOpen, setLangPickerOpen] = useState(false);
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

  const renderSectionCard = (sec: TipSection, tone: 'visitor' | 'creator') => {
    const Icon = SECTION_ICONS[sec.id] || CheckCircle2;
    const fullText = `${sec.title}. ${sec.paragraphs.join(' ')}`;
    const iconBoxClass =
      tone === 'visitor'
        ? sec.id === 'save-star'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : 'bg-sky-50 border-sky-200 text-[#0284c7]'
        : 'bg-indigo-50 border-indigo-200 text-indigo-700';

    return (
      <section key={sec.id} className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div
              className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxClass}`}
            >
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
  };

  return (
    <div className="space-y-5">
      {/* Header + Independent Tips Language Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-[#0f172a]">{copy.heading}</h1>
          <p className="text-sm text-slate-600 mt-1">{copy.subheading}</p>
        </div>

        <div className="shrink-0 w-full sm:w-56">
          <SelectFieldTrigger
            ariaLabel={copy.langLabel}
            icon={<Globe className="h-4 w-4" />}
            valueLabel={
              LANGUAGE_OPTIONS.find((opt) => opt.code === tipsLang)?.displayLabel || 'English'
            }
            onClick={() => setLangPickerOpen(true)}
          />
        </div>
      </div>

      <AppSelectModal
        open={langPickerOpen}
        title={copy.langLabel}
        value={tipsLang}
        searchable
        searchPlaceholder="Search language..."
        options={LANGUAGE_OPTIONS.map((opt) => ({
          value: opt.code,
          label: opt.displayLabel,
        }))}
        onSelect={(val) => {
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            setSpeakingCardId(null);
          }
          setTipsLang(val as LanguageCode);
        }}
        onClose={() => setLangPickerOpen(false)}
      />

      {/* PART 1: General Visitor & Profile Tips FIRST */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 pt-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0284c7]" />
          <p className="text-xs font-bold uppercase tracking-wider text-[#0266b8]">
            {copy.visitorGroupLabel}
          </p>
        </div>
        {copy.visitorSections.map((sec) => renderSectionCard(sec, 'visitor'))}
      </div>

      {/* PART 2: Channel & Creator Guide AT THE END */}
      <div className="space-y-3 pt-3 border-t border-slate-200">
        <div className="flex items-center gap-2 pt-1">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            {copy.creatorGroupLabel}
          </p>
        </div>
        {copy.creatorSections.map((sec) => renderSectionCard(sec, 'creator'))}

        {/* 6 Guidelines + Auto-Suspend & Appeals */}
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
              `${copy.guidelinesTitle}. ${copy.guidelinesLead} ${APPEALS_EMAIL}. ${GUIDELINE_LABELS.map((g) => `${g.label}: ${g.description}`).join('. ')}.`
            )}
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">
            {copy.guidelinesLead}{' '}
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
    </div>
  );
}
