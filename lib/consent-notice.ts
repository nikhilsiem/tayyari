// The notice a parent reads before agreeing (DPDP Act s.5 and s.9). Plain words, English and Hindi.
// A change in substance must bump CONSENT_NOTICE_VERSION in lib/server/accounts.ts; each consent stores the
// version the parent saw.
export interface NoticeSection {
  title: string;
  points: string[];
}
export interface Notice {
  heading: (child: string) => string;
  intro: string;
  sections: NoticeSection[];
  agree: string;
  withdraw: string;
}

const grievance = process.env.NEXT_PUBLIC_GRIEVANCE_CONTACT;

export const NOTICE: Record<"en" | "hi", Notice> = {
  en: {
    heading: (child) => `${child} wants to use Brightor`,
    intro: "Brightor is an AI tutor: students ask study doubts by voice, text or photo and get answers in their language. Because your child is under 18, the law needs your consent first. Please read this, then agree or say no.",
    sections: [
      {
        title: "What we collect",
        points: [
          "Your child's phone number, name and birth year, to sign them in.",
          "Their questions: typed text, voice (turned into text) and photos of questions.",
          "Your phone number and when you agreed or withdrew, as proof of consent.",
        ],
      },
      {
        title: "Why",
        points: [
          "To answer your child's study doubts.",
          "To show their teacher which topics students find hard. The teacher sees questions without your child's name or number.",
          "We do not show ads, do not sell data, and do not track your child for advertising.",
        ],
      },
      {
        title: "Who processes it for us",
        points: [
          "AI services that write answers and read photos: Groq (servers outside India) and Sarvam (India).",
          "Speech services that turn voice into text and text into voice: Sarvam (India).",
          "Hosting and database: Vercel and Neon, in Mumbai.",
          "They use the data only to give the answer. We are confirming in writing that none of them trains AI models on it.",
        ],
      },
      {
        title: "How long, and your rights",
        points: [
          "We keep the account and questions while the account is open. Deleting the account erases the name, the phone number and the questions on teachers' dashboards.",
          "You can withdraw consent at any time on this same page. Your child is then stopped at once.",
          "You can ask us what we hold, to correct it, or to erase it.",
          grievance ? `Questions or complaints: ${grievance}.` : "A grievance contact will be published here before public launch.",
          "You can also complain to the Data Protection Board of India.",
        ],
      },
    ],
    agree: "I am the parent or lawful guardian of this child, I have read this notice, and I agree.",
    withdraw: "I withdraw my consent. Stop my child's use of Brightor.",
  },
  hi: {
    heading: (child) => `${child} Brightor इस्तेमाल करना चाहते हैं`,
    intro: "Brightor एक AI ट्यूटर है: छात्र आवाज़, टेक्स्ट या फ़ोटो से पढ़ाई के सवाल पूछते हैं और अपनी भाषा में जवाब पाते हैं। आपका बच्चा 18 साल से छोटा है, इसलिए क़ानून के अनुसार पहले आपकी सहमति ज़रूरी है। कृपया इसे पढ़ें, फिर हाँ या ना कहें।",
    sections: [
      {
        title: "हम क्या लेते हैं",
        points: [
          "बच्चे का फ़ोन नंबर, नाम और जन्म का साल, साइन इन के लिए।",
          "उनके सवाल: टाइप किया टेक्स्ट, आवाज़ (टेक्स्ट में बदली हुई) और सवालों की फ़ोटो।",
          "आपका फ़ोन नंबर और आपने कब सहमति दी या वापस ली, सबूत के तौर पर।",
        ],
      },
      {
        title: "क्यों",
        points: [
          "बच्चे के पढ़ाई के सवालों का जवाब देने के लिए।",
          "टीचर को दिखाने के लिए कि छात्रों को कौन से टॉपिक मुश्किल लगते हैं। टीचर सवाल देखते हैं, बच्चे का नाम या नंबर नहीं।",
          "हम विज्ञापन नहीं दिखाते, डेटा नहीं बेचते, और विज्ञापन के लिए बच्चे को ट्रैक नहीं करते।",
        ],
      },
      {
        title: "हमारे लिए कौन इसे प्रोसेस करता है",
        points: [
          "जवाब लिखने और फ़ोटो पढ़ने वाली AI सेवाएँ: Groq (भारत के बाहर के सर्वर) और Sarvam (भारत)।",
          "आवाज़ को टेक्स्ट और टेक्स्ट को आवाज़ में बदलने वाली सेवा: Sarvam (भारत)।",
          "होस्टिंग और डेटाबेस: Vercel और Neon, मुंबई में।",
          "वे डेटा सिर्फ़ जवाब देने के लिए इस्तेमाल करते हैं। हम लिखित में पक्का कर रहे हैं कि इनमें से कोई इस पर AI मॉडल ट्रेन नहीं करता।",
        ],
      },
      {
        title: "कितने समय तक, और आपके अधिकार",
        points: [
          "अकाउंट खुला रहने तक हम अकाउंट और सवाल रखते हैं। अकाउंट डिलीट करने पर नाम, फ़ोन नंबर और टीचर के डैशबोर्ड पर सवाल मिट जाते हैं।",
          "आप इसी पेज पर कभी भी सहमति वापस ले सकते हैं। तब बच्चे का इस्तेमाल तुरंत रुक जाता है।",
          "आप पूछ सकते हैं कि हमारे पास क्या है, उसे सुधारने या मिटाने को कह सकते हैं।",
          grievance ? `सवाल या शिकायत: ${grievance}।` : "शिकायत के लिए संपर्क सार्वजनिक लॉन्च से पहले यहाँ दिया जाएगा।",
          "आप भारत के डेटा प्रोटेक्शन बोर्ड से भी शिकायत कर सकते हैं।",
        ],
      },
    ],
    agree: "मैं इस बच्चे का माता-पिता या क़ानूनी अभिभावक हूँ, मैंने यह सूचना पढ़ ली है, और मैं सहमत हूँ।",
    withdraw: "मैं अपनी सहमति वापस लेता/लेती हूँ। मेरे बच्चे का Brightor इस्तेमाल बंद करें।",
  },
};
