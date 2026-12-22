import type { EventCategory, EventImageKey } from './constants';

export type MiniGameKind = 'trivia_iraqi' | 'trivia_respect' | 'memory' | 'guess_number' | 'xo';

export interface ReadyActivityTemplate {
  key: string;
  kind: 'game' | 'event';
  gameKind?: MiniGameKind;
  title: string;
  description: string;
  category: EventCategory;
  location: string;
  eventDateText: string;
  imageKey: EventImageKey;
}

export const READY_ACTIVITIES: ReadyActivityTemplate[] = [
  {
    key: 'game-trivia-iraqi',
    kind: 'game',
    gameKind: 'trivia_iraqi',
    title: 'لعبة الفوازير والأسئلة العراقية',
    description: 'تحدي أسئلة سريعة عن الثقافة العراقية والأمثال والمعلومات العامة — جاوب أكبر عدد صح وحقق أعلى نتيجة.',
    category: 'تحديات المجتمع',
    location: 'داخل التطبيق · لعبة تفاعلية',
    eventDateText: 'مباشرة الآن عند تفعيل الإدارة',
    imageKey: 'crest',
  },
  {
    key: 'game-trivia-respect',
    kind: 'game',
    gameKind: 'trivia_respect',
    title: 'مسابقة ملك معلومات رسبكت والـ RP',
    description: 'اختبر خبرتك بقوانين وأساسيات الرول بلاي وتفاصيل مجتمع رسبكت عبر جولة أسئلة اختيار من متعدد.',
    category: 'تحديات المجتمع',
    location: 'داخل التطبيق · لعبة تفاعلية',
    eventDateText: 'مباشرة الآن عند تفعيل الإدارة',
    imageKey: 'hero',
  },
  {
    key: 'game-memory',
    kind: 'game',
    gameKind: 'memory',
    title: 'لعبة تحدي الذاكرة (رموز رسبكت)',
    description: 'اقلب البطاقات وطابق كل زوج متشابه بأقل عدد من المحاولات وبأسرع وقت ممكن.',
    category: 'تحديات المجتمع',
    location: 'داخل التطبيق · لعبة تفاعلية',
    eventDateText: 'مباشرة الآن عند تفعيل الإدارة',
    imageKey: 'race',
  },
  {
    key: 'game-guess-number',
    kind: 'game',
    gameKind: 'guess_number',
    title: 'لعبة خمن الرقم السري',
    description: 'حاول اكتشاف الرقم السري بين 1 و100 بأقل عدد من المحاولات اعتماداً على تلميحات أعلى وأقل.',
    category: 'تحديات المجتمع',
    location: 'داخل التطبيق · لعبة تفاعلية',
    eventDateText: 'مباشرة الآن عند تفعيل الإدارة',
    imageKey: 'patrol',
  },
  {
    key: 'game-xo',
    kind: 'game',
    gameKind: 'xo',
    title: 'لعبة تحدي XO السريعة',
    description: 'مواجهة ذكاء سريعة في إكس أو داخل التطبيق — اربح الجولات وشارك نتيجتك ويا الشباب بالشات.',
    category: 'تحديات المجتمع',
    location: 'داخل التطبيق · لعبة تفاعلية',
    eventDateText: 'مباشرة الآن عند تفعيل الإدارة',
    imageKey: 'crest',
  },
  {
    key: 'event-drift-night',
    kind: 'event',
    title: 'سباق الهجولة والدريفت الليلي',
    description: 'تحدي استعراض ودريفت مفتوح لكل أعضاء المجتمع مع تقييم لأفضل تحكم وشكل سيارة.',
    category: 'سباقات',
    location: 'ميناء المدينة المفتوح',
    eventDateText: 'الليلة · يحدده المشرف بالشات',
    imageKey: 'race',
  },
  {
    key: 'event-car-meet',
    kind: 'event',
    title: 'تجمع السيارات المعدّلة والتصوير',
    description: 'عرض جماعي لأحلى السيارات المعدّلة وجلسة تصوير ليلية جماعية لأعضاء مجتمع رسبكت.',
    category: 'تجمع سيارات',
    location: 'سطح المرآب المركزي',
    eventDateText: 'الجمعة الساعة 9:00 مساءً بتوقيت بغداد',
    imageKey: 'hero',
  },
  {
    key: 'event-mafia-night',
    kind: 'event',
    title: 'ليلة المافيا والغموض الجماعية',
    description: 'جلسة لعب جماعية مشوّقة بإدارة أحد المشرفين — سجّل حضورك وشاركنا بالجولة عبر الشات.',
    category: 'دوريات وسيناريو',
    location: 'الشات العام · جلسة مباشرة',
    eventDateText: 'السبت الساعة 10:00 مساءً بتوقيت بغداد',
    imageKey: 'patrol',
  },
];

export function findReadyGameByTitle(title: string): ReadyActivityTemplate | undefined {
  return READY_ACTIVITIES.find((item) => item.kind === 'game' && item.title === title);
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export const IRAQI_TRIVIA_QUESTIONS: QuizQuestion[] = [
  {
    question: 'ما هو الاسم القديم لمدينة بغداد؟',
    options: ['مدينة السلام', 'مدينة الورد', 'دار النور', 'بوابة الشرق'],
    correctIndex: 0,
  },
  {
    question: 'أي نهرين يُعرف بهما العراق بلاد ما بين النهرين؟',
    options: ['النيل والبردى', 'دجلة والفرات', 'الأردن والعاصي', 'ليطاني وخابور'],
    correctIndex: 1,
  },
  {
    question: 'شنو معنى المثل العراقي: "الما يعرف تدابيره حنطته تاكل شعيره"؟',
    options: [
      'الزراعة تحتاج ماء كثير',
      'سوء التدبير يضيع الفرص',
      'الصبر يجلب الرزق',
      'التعاون يسهل العمل',
    ],
    correctIndex: 1,
  },
  {
    question: 'أي محافظة عراقية تُلقب بـ "ثغر العراق الباسم"؟',
    options: ['الموصل', 'النجف', 'البصرة', 'كربلاء'],
    correctIndex: 2,
  },
  {
    question: 'ما هي الأكلة العراقية الأشهر في ريوك يوم الجمعة؟',
    options: ['باجة', 'مسكوف', 'دولمة', 'قوزي'],
    correctIndex: 0,
  },
  {
    question: 'في أي محافظة تقع آثار بابل التاريخية؟',
    options: ['ذي قار', 'بابل', 'واسط', 'ديالى'],
    correctIndex: 1,
  },
];

export const RESPECT_TRIVIA_QUESTIONS: QuizQuestion[] = [
  {
    question: 'شنو يعني اختصار RP في عالم الألعاب؟',
    options: ['تقمّص الأدوار (Role Play)', 'سرعة السباق', 'نقاط الشراء', 'حجم الخريطة'],
    correctIndex: 0,
  },
  {
    question: 'شنو أهم قاعدة حتى تكون تجربة الرول بلاي ممتعة للكل؟',
    options: [
      'احترام القوانين وبقية اللاعبين',
      'الخروج عن الشخصية دائماً',
      'تجاهل السيناريوهات',
      'اللعب الفردي فقط',
    ],
    correctIndex: 0,
  },
  {
    question: 'إذا شفت خطأ أو عندك اقتراح لتحسين المجتمع، وين تكتبه؟',
    options: [
      'بقناة الاقتراحات والتطوير',
      'بإلغاء حسابك',
      'بالشات العام بشكل عشوائي',
      'ما تكول لأحد',
    ],
    correctIndex: 0,
  },
  {
    question: 'شنو يعني Meta Gaming في الـ RP؟',
    options: [
      'استخدام معلومات من خارج اللعبة داخلها',
      'تعديل السيارات',
      'التجمع الليلي',
      'تبديل ملابس الشخصية',
    ],
    correctIndex: 0,
  },
  {
    question: 'هذا التطبيق شنو يمثل بالضبط؟',
    options: [
      'مجتمع محبي سيرفر رسبكت للعراقيين',
      'متجر سيارات حقيقي',
      'موقع أخبار رياضية',
      'تطبيق خرائط',
    ],
    correctIndex: 0,
  },
  {
    question: 'منو يقدر يفعّل الفعاليات والألعاب الجاهزة داخل التطبيق؟',
    options: [
      'أعضاء الإدارة (الرئيس، نائب الرئيس، المشرف)',
      'أي زائر بدون تسجيل دخول',
      'المتصفح تلقائياً',
      'لا أحد',
    ],
    correctIndex: 0,
  },
];
