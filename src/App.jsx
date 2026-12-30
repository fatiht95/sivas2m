import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';
import {
  Trophy,
  Users,
  Calendar,
  CreditCard,
  Shield,
  Home,
  UserCheck,
  Plus,
  Edit3,
  Trash2,
  X,
  Check,
  AlertCircle,
  Clock,
  Phone,
  MapPin,
  Instagram,
  Copy,
  MessageSquare,
  MessageCircle,
  Send,
  Bell,
  Camera,
  Receipt,
  CheckCircle,
  XCircle,
  Handshake,
  ExternalLink,
  LogOut,
  Lock,
  KeyRound,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  Wallet
} from 'lucide-react';

// ==================== FIREBASE BAĞLANTISI ====================
const firebaseConfig = {
  apiKey: 'AIzaSyA5e45ia4IF7-EUtK-29L3TytF1cE4kESE',
  authDomain: 'sivas-2m-futbol.firebaseapp.com',
  projectId: 'sivas-2m-futbol',
  storageBucket: 'sivas-2m-futbol.firebasestorage.app',
  messagingSenderId: '750781191121',
  appId: '1:750781191121:web:92e03ec3dc438f192c06f0'
};

let db = null;
try {
  const firebaseApp = initializeApp(firebaseConfig);
  db = getFirestore(firebaseApp);
} catch (err) {
  console.warn('Firebase başlatılamadı, localStorage ile devam ediliyor:', err);
}

const CLOUD_DOC_REF = db ? doc(db, 'sivas2m', 'appData') : null;

// ==================== YARDIMCI FONKSİYONLAR ====================
const MS_PER_DAY = 1000 * 60 * 60 * 24;

const todayISO = () => new Date().toISOString().split('T')[0];

const addDaysISO = (dateStr, days) => {
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return todayISO();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const formatDateTR = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const daysBetween = (startStr, endStr) => {
  const a = new Date(startStr + 'T00:00:00');
  const b = new Date(endStr + 'T00:00:00');
  return Math.floor((b - a) / MS_PER_DAY);
};

const normalizePhone = (val) =>
  (val || '').replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '');

const getStudentFeeStatus = (student) => {
  const start = student.startDate || todayISO();
  const paidCount = (student.payments || []).length;
  const currentDueDate = addDaysISO(start, paidCount * 30);
  const nextRenewalDate = addDaysISO(start, (paidCount + 1) * 30);
  const daysLeft = daysBetween(todayISO(), currentDueDate);
  const isOverdue = daysLeft < 0;
  const isUpcoming = !isOverdue && daysLeft <= 7;
  return {
    paidCount,
    currentDueDate,
    nextRenewalDate,
    daysLeft,
    isOverdue,
    isUpcoming
  };
};

const loadStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const getCountdown = () => {
  const target = new Date('2027-01-09T11:45:00+03:00').getTime();
  const now = Date.now();
  const diff = target - now;
  if (diff <= 0) {
    return { started: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    started: false,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60)
  };
};

// ==================== VARSAYILAN VERİLER ====================
const DEFAULT_MISSION = {
  title: 'Sivas’ta Geleceğin Futbolcularını Yetiştiriyoruz',
  subtitle:
    '6–13 yaş grubu çocuklarımız için güvenli, disiplinli ve modern antrenman ortamında teknik, taktik ve koordinasyon odaklı futbol eğitimi.',
  points: [
    'Yaş gruplarına özel bilimsel antrenman programı',
    'Teknik, taktik, koordinasyon ve özgüven gelişimi',
    'Üniversite Yolu üzeri Metropol Halısaha’da kapalı ve güvenli tesis',
    'Düzenli veli bilgilendirmesi ve şeffaf aidat takibi'
  ]
};

const DEFAULT_SITE_SETTINGS = {
  academyName: 'SİVAS 2M FUTBOL OKULU',
  tagline: 'Geleceğin Yıldızları',
  seasonBadge: 'Sezon Açılışı: 9 Ocak 2027 Cumartesi • 11:45',
  logoUrl: '',
  phone1: '0553 635 18 52',
  phone1Label: 'Muhammed Demir',
  phone2: '0543 788 80 31',
  phone2Label: 'Muhammed Fatih Turgut',
  whatsapp1: '905536351852',
  whatsapp2: '905437888031',
  address: 'Üniversite Yolu üzeri Metropol Halısaha, Sivas',
  mapUrl: 'https://maps.app.goo.gl/LXmpiTzgv6hocpjK6',
  instagram: '@sivas2mfutbolokulu'
};

const DEFAULT_GROUPS = [
  {
    id: 'grp-1',
    name: 'U8 Minikler',
    ageRange: '6–9 Yaş (2018 ve sonrası)',
    days: 'Cumartesi - Pazar',
    time: '11:45 - 13:00',
    location: 'Üniversite Yolu üzeri Metropol Halısaha'
  },
  {
    id: 'grp-2',
    name: 'U10–U11 Yıldızlar',
    ageRange: '10–11 Yaş',
    days: 'Cumartesi - Pazar',
    time: '11:45 - 13:00',
    location: 'Üniversite Yolu üzeri Metropol Halısaha'
  },
  {
    id: 'grp-3',
    name: 'U12–U13 Gelişim',
    ageRange: '12–13 Yaş',
    days: 'Cumartesi - Pazar',
    time: '11:45 - 13:00',
    location: 'Üniversite Yolu üzeri Metropol Halısaha'
  }
];

const DEFAULT_COACHES = [
  {
    id: 'cch-1',
    name: 'Muhammed Demir',
    role: 'Baş Antrenör',
    license: 'Altyapı & Teknik Gelişim Uzmanı',
    phone: '0553 635 18 52',
    photoUrl: ''
  },
  {
    id: 'cch-2',
    name: 'Muhammed Fatih Turgut',
    role: 'Antrenör',
    license: 'Koordinasyon & Taktik Eğitmeni',
    phone: '0543 788 80 31',
    photoUrl: ''
  }
];

const DEFAULT_STUDENTS = [
  {
    id: 'stu-1',
    name: 'Kerem Yılmaz',
    birthYear: '2017',
    parentName: 'Ahmet Yılmaz',
    parentPhone: '0532 111 22 33',
    groupId: 'grp-1',
    startDate: '2026-11-01',
    monthlyFee: 2500,
    photoUrl: '',
    payments: [
      { id: 'pay-1', date: '2026-11-01', amount: 2500, note: '1. Dönem (Kayıt)' },
      { id: 'pay-2', date: '2026-12-01', amount: 2500, note: '2. Dönem' }
    ]
  },
  {
    id: 'stu-2',
    name: 'Eymen Aras Kaya',
    birthYear: '2015',
    parentName: 'Ayşe Kaya',
    parentPhone: '0533 444 55 66',
    groupId: 'grp-2',
    startDate: '2026-10-15',
    monthlyFee: 2500,
    photoUrl: '',
    payments: [
      { id: 'pay-3', date: '2026-10-15', amount: 2500, note: '1. Dönem' },
      { id: 'pay-4', date: '2026-11-14', amount: 2500, note: '2. Dönem' }
    ]
  }
];

const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    title: 'Yeni Sezon Açılışı: 9 Ocak 2027 Cumartesi 11:45',
    content:
      'Sivas 2M Futbol Okulu yeni sezon antrenmanlarımız 9 Ocak 2027 Cumartesi günü saat 11:45’te Üniversite Yolu üzeri Metropol Halısaha tesisimizde başlayacaktır.',
    date: '2026-12-20'
  }
];

const DEFAULT_BANK = {
  bankName: 'Ziraat Bankası',
  accountHolder: 'Sivas 2M Futbol Okulu',
  iban: 'TR00 0001 0000 0000 0000 0000 01',
  note: 'Açıklama kısmına mutlaka öğrencinin Adı Soyadı ve dönem bilgisini yazınız.'
};

const DEFAULT_PAYMENT_NOTIFICATIONS = [
  {
    id: 'pnot-1',
    studentId: 'stu-2',
    amount: 2500,
    date: '2026-12-25',
    note: 'Ayşe Kaya - Eymen Aras Kaya 3. dönem aidatı Havale/EFT',
    status: 'pending',
    adminNote: '',
    createdAt: '2026-12-25'
  }
];

const DEFAULT_SPONSORS = [
  {
    id: 'spn-1',
    name: 'Öztemur Yapı Dekorasyon',
    tier: 'Ana Sponsor',
    website: '',
    logoUrl: ''
  }
];

const DEFAULT_MESSAGES = [
  {
    id: 'msg-1',
    source: 'Veli Paneli',
    senderName: 'Ahmet Yılmaz',
    senderPhone: '0532 111 22 33',
    studentId: 'stu-1',
    text: 'Hocam yeni sezon için forma bedenini ne zaman bildireceğiz?',
    reply: 'Merhaba Ahmet Bey, ilk antrenman günü tesisimizde ölçü alacağız.',
    date: '2026-12-23'
  }
];

const DEFAULT_ADMINS = [
  {
    id: 'adm-1',
    username: 'admin',
    password: '2m2027',
    fullName: 'Kulüp Yöneticisi'
  }
];

// ==================== ANA BİLEŞEN ====================
export default function App() {
  const [view, setView] = useState(() => loadStorage('s2m_v4_view', 'home'));
  const [adminTab, setAdminTab] = useState(() => loadStorage('s2m_v4_admin_tab', 'overview'));
  const [darkMode, setDarkMode] = useState(() => loadStorage('s2m_v4_dark', false));
  const [countdown, setCountdown] = useState(getCountdown);
  const [openFaq, setOpenFaq] = useState(0);
  const [activeSlide, setActiveSlide] = useState(0);
  // Kalıcı Veriler
  const [mission, setMission] = useState(() => loadStorage('s2m_v4_mission', DEFAULT_MISSION));
  const [siteSettings, setSiteSettings] = useState(() =>
    loadStorage('s2m_v4_site_settings', DEFAULT_SITE_SETTINGS)
  );
  const [groups, setGroups] = useState(() => loadStorage('s2m_v4_groups', DEFAULT_GROUPS));
  const [coaches, setCoaches] = useState(() => loadStorage('s2m_v4_coaches', DEFAULT_COACHES));
  const [students, setStudents] = useState(() => loadStorage('s2m_v4_students', DEFAULT_STUDENTS));
  const [announcements, setAnnouncements] = useState(() =>
    loadStorage('s2m_v4_announcements', DEFAULT_ANNOUNCEMENTS)
  );
  const [bankInfo, setBankInfo] = useState(() => loadStorage('s2m_v4_bank', DEFAULT_BANK));
  const [paymentNotifications, setPaymentNotifications] = useState(() =>
    loadStorage('s2m_v4_payment_notifications', DEFAULT_PAYMENT_NOTIFICATIONS)
  );
  const [sponsors, setSponsors] = useState(() => loadStorage('s2m_v4_sponsors', DEFAULT_SPONSORS));
  const [messages, setMessages] = useState(() => loadStorage('s2m_v4_messages', DEFAULT_MESSAGES));
  const [admins, setAdmins] = useState(() => loadStorage('s2m_v4_admins', DEFAULT_ADMINS));
  const [cashTransactions, setCashTransactions] = useState(() =>
    loadStorage('s2m_v4_cash', [])
  );

  // Yönetici Oturumu
  const [currentAdmin, setCurrentAdmin] = useState(() => loadStorage('s2m_v4_session_admin', null));
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState('all');

  // Veli Paneli
  const [selectedParentStudentId, setSelectedParentStudentId] = useState(
    () => (students[0] && students[0].id) || ''
  );
  const [parentPhoneInput, setParentPhoneInput] = useState('');
  const [parentPasswordInput, setParentPasswordInput] = useState('');
  const [parentConfirmPassword, setParentConfirmPassword] = useState('');
  const [parentAuthStep, setParentAuthStep] = useState('phone');
  const [pendingParentPhone, setPendingParentPhone] = useState('');
  const [parentPasswords, setParentPasswords] = useState(() =>
    loadStorage('s2m_v4_parent_passwords', {})
  );
  const [loggedParentPhone, setLoggedParentPhone] = useState(() =>
    loadStorage('s2m_v4_parent_phone', '')
  );
  const [parentLoginError, setParentLoginError] = useState('');

  // Toast
  const [toast, setToast] = useState('');
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Görünüm & Sekme Kalıcılık
  useEffect(() => localStorage.setItem('s2m_v4_view', JSON.stringify(view)), [view]);
  useEffect(() => localStorage.setItem('s2m_v4_admin_tab', JSON.stringify(adminTab)), [adminTab]);

  // Geri Sayım Zamanlayıcısı
  useEffect(() => {
    const id = setInterval(() => setCountdown(getCountdown()), 1000);
    return () => clearInterval(id);
  }, []);

  // Otomatik Vitrin Geçişi (4.5 saniyede bir)
  useEffect(() => {
    const id = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 4);
    }, 4500);
    return () => clearInterval(id);
  }, []);

  // Karanlık Mod Kalıcılık
  useEffect(() => {
    localStorage.setItem('s2m_v4_dark', JSON.stringify(darkMode));
  }, [darkMode]);

  // Firebase Bulut Senkronizasyonu
  const isRemoteUpdate = useRef(false);
  const [cloudReady, setCloudReady] = useState(false);

  useEffect(() => {
    if (!CLOUD_DOC_REF) {
      setCloudReady(true);
      return;
    }
    const unsub = onSnapshot(
      CLOUD_DOC_REF,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          isRemoteUpdate.current = true;
          if (data.mission) setMission(data.mission);
          if (data.siteSettings) setSiteSettings(data.siteSettings);
          if (data.groups) setGroups(data.groups);
          if (data.coaches) setCoaches(data.coaches);
          if (data.students) setStudents(data.students);
          if (data.announcements) setAnnouncements(data.announcements);
          if (data.bankInfo) setBankInfo(data.bankInfo);
          if (data.paymentNotifications) setPaymentNotifications(data.paymentNotifications);
          if (data.sponsors) setSponsors(data.sponsors);
          if (data.messages) setMessages(data.messages);
          if (data.admins) setAdmins(data.admins);
          if (data.parentPasswords) setParentPasswords(data.parentPasswords);
          if (data.cashTransactions) setCashTransactions(data.cashTransactions);
          setTimeout(() => {
            isRemoteUpdate.current = false;
          }, 300);
        }
        setCloudReady(true);
      },
      (err) => {
        console.warn('Firestore dinleme hatası:', err);
        setCloudReady(true);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!CLOUD_DOC_REF || !cloudReady || isRemoteUpdate.current) return;
    const timer = setTimeout(() => {
      setDoc(CLOUD_DOC_REF, {
        mission,
        siteSettings,
        groups,
        coaches,
        students,
        announcements,
        bankInfo,
        paymentNotifications,
        sponsors,
        messages,
        admins,
        parentPasswords,
        cashTransactions,
        updatedAt: new Date().toISOString()
      }).catch((err) => console.warn('Firestore kaydetme hatası:', err));
    }, 600);
    return () => clearTimeout(timer);
  }, [
    cloudReady,
    mission,
    siteSettings,
    groups,
    coaches,
    students,
    announcements,
    bankInfo,
    paymentNotifications,
    sponsors,
    messages,
    admins,
    parentPasswords,
    cashTransactions
  ]);

  // localStorage Kayıt
  useEffect(() => localStorage.setItem('s2m_v4_mission', JSON.stringify(mission)), [mission]);
  useEffect(
    () => localStorage.setItem('s2m_v4_site_settings', JSON.stringify(siteSettings)),
    [siteSettings]
  );
  useEffect(() => localStorage.setItem('s2m_v4_groups', JSON.stringify(groups)), [groups]);
  useEffect(() => localStorage.setItem('s2m_v4_coaches', JSON.stringify(coaches)), [coaches]);
  useEffect(() => localStorage.setItem('s2m_v4_students', JSON.stringify(students)), [students]);
  useEffect(
    () => localStorage.setItem('s2m_v4_announcements', JSON.stringify(announcements)),
    [announcements]
  );
  useEffect(() => localStorage.setItem('s2m_v4_bank', JSON.stringify(bankInfo)), [bankInfo]);
  useEffect(
    () =>
      localStorage.setItem(
        's2m_v4_payment_notifications',
        JSON.stringify(paymentNotifications)
      ),
    [paymentNotifications]
  );
  useEffect(() => localStorage.setItem('s2m_v4_sponsors', JSON.stringify(sponsors)), [sponsors]);
  useEffect(() => localStorage.setItem('s2m_v4_messages', JSON.stringify(messages)), [messages]);
  useEffect(() => localStorage.setItem('s2m_v4_admins', JSON.stringify(admins)), [admins]);
  useEffect(
    () => localStorage.setItem('s2m_v4_cash', JSON.stringify(cashTransactions)),
    [cashTransactions]
  );
  useEffect(
    () => localStorage.setItem('s2m_v4_session_admin', JSON.stringify(currentAdmin)),
    [currentAdmin]
  );
  useEffect(
    () => localStorage.setItem('s2m_v4_parent_phone', JSON.stringify(loggedParentPhone)),
    [loggedParentPhone]
  );
  useEffect(
    () => localStorage.setItem('s2m_v4_parent_passwords', JSON.stringify(parentPasswords)),
    [parentPasswords]
  );

  // Fotoğraf Önizlemeleri & Modallar
  const [studentPhotoPreview, setStudentPhotoPreview] = useState('');
  const [coachPhotoPreview, setCoachPhotoPreview] = useState('');
  const [sponsorLogoPreview, setSponsorLogoPreview] = useState('');
  const [studentModal, setStudentModal] = useState({ open: false, data: null });
  const [groupModal, setGroupModal] = useState({ open: false, data: null });
  const [coachModal, setCoachModal] = useState({ open: false, data: null });
  const [sponsorModal, setSponsorModal] = useState({ open: false, data: null });
  const [adminModal, setAdminModal] = useState({ open: false, data: null });
  const [historyModalStudent, setHistoryModalStudent] = useState(null);

  // Sıkça Sorulan Sorular
  const faqItems = [
    {
      q: 'Antrenmanlar nerede, hangi gün ve saatlerde yapılıyor?',
      a: 'Antrenmanlarımız Üniversite Yolu üzeri Metropol Halısaha’da Cumartesi ve Pazar günleri yapılmaktadır. Kış dönemi saatlerimiz 11:45 – 13:00 arası, yaz dönemi saatlerimiz ise 10:00 – 14:00 arasındadır. Yeni sezonumuz 9 Ocak 2027 Cumartesi saat 11:45’te başlıyor.'
    },
    {
      q: 'Antrenmanlar ne kadar sürüyor ve içerik nasıldır?',
      a: 'Her antrenmanımız 1 saat 15 dakika sürmektedir. Yaş gruplarına özel olarak temel futbol becerileri (pas, şut, top kontrolü, dripling), koordinasyon, çeviklik, denge ve takım oyunu odaklı grup çalışmaları yapılmaktadır.'
    },
    {
      q: 'Forma almak zorunlu mu?',
      a: 'Hayır, forma seti almak kesinlikle zorunlu değildir. Dileyen velilerimiz için kulübümüzde forma + şort + çorap seti satışımız mevcuttur; beden seçimi ve taleplerinizi Veli Paneli üzerinden kolayca iletebilirsiniz.'
    },
    {
      q: 'Servis imkanınız ve hava koşulları nasıl?',
      a: 'Talep eden velilerimiz için adres takipli ve güvenli servis desteğimiz bulunmaktadır. Ayrıca tesisimiz kapalı halısaha olduğu için soğuk, yağmur veya kar gibi hava koşullarından etkilenmeden kesintisiz eğitim devam eder.'
    },
    {
      q: 'Aidat ve forma takibini nasıl yapıyoruz?',
      a: 'Kayıtlı telefon numaranızla Veli Paneli’ne giriş yaparak aidat durumunuzu, ödeme bildirimlerinizi, duyuruları ve forma seti talebinizi tek yerden şeffaf şekilde takip edebilirsiniz.'
    }
  ];

  // Fotoğraf Küçültme
  const handlePhotoFileChange = (e, setPreview) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const max = 240;
        let { width, height } = img;
        if (width > height) {
          if (width > max) {
            height = Math.round((height * max) / width);
            width = max;
          }
        } else {
          if (height > max) {
            width = Math.round((width * max) / height);
            height = max;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        setPreview(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  // ==================== GİRİŞ / ÇIKIŞ ====================
  const handleAdminLogin = (e) => {
    e.preventDefault();
    const found = admins.find(
      (a) => a.username === loginUsername.trim() && a.password === loginPassword
    );
    if (!found) {
      setLoginError('Kullanıcı adı veya şifre hatalı.');
      return;
    }
    setCurrentAdmin(found);
    setLoginError('');
    setLoginUsername('');
    setLoginPassword('');
    showToast('Hoş geldiniz, ' + found.fullName);
  };

  const handleAdminLogout = () => {
    setCurrentAdmin(null);
    showToast('Yönetici oturumu kapatıldı.');
  };

  const parentStudents = loggedParentPhone
    ? students.filter((s) => normalizePhone(s.parentPhone) === normalizePhone(loggedParentPhone))
    : [];

  const handleParentLogin = (e) => {
    e.preventDefault();
    const cleaned = normalizePhone(parentPhoneInput);
    if (!cleaned || cleaned.length < 10) {
      setParentLoginError('Lütfen geçerli bir telefon numarası giriniz.');
      return;
    }
    const matches = students.filter((s) => normalizePhone(s.parentPhone) === cleaned);
    if (matches.length === 0) {
      setParentLoginError('Bu telefon numarasına kayıtlı öğrenci bulunamadı.');
      return;
    }
    setPendingParentPhone(cleaned);
    setParentLoginError('');
    setParentPasswordInput('');
    setParentConfirmPassword('');
    if (!parentPasswords[cleaned]) {
      setParentAuthStep('set_password');
    } else {
      setParentAuthStep('enter_password');
    }
  };

  const handleParentSetPassword = (e) => {
    e.preventDefault();
    if (parentPasswordInput.length < 4) {
      setParentLoginError('Şifreniz en az 4 karakter olmalıdır.');
      return;
    }
    if (parentPasswordInput !== parentConfirmPassword) {
      setParentLoginError('Şifreler birbiriyle eşleşmiyor.');
      return;
    }
    const matches = students.filter((s) => normalizePhone(s.parentPhone) === pendingParentPhone);
    setParentPasswords((prev) => ({
      ...prev,
      [pendingParentPhone]: parentPasswordInput
    }));
    setLoggedParentPhone(pendingParentPhone);
    setSelectedParentStudentId(matches[0]?.id || '');
    setParentAuthStep('phone');
    setParentPhoneInput('');
    setParentPasswordInput('');
    setParentConfirmPassword('');
    setParentLoginError('');
    showToast('Şifreniz oluşturuldu ve giriş yapıldı.');
  };

  const handleParentVerifyPassword = (e) => {
    e.preventDefault();
    if (parentPasswords[pendingParentPhone] !== parentPasswordInput) {
      setParentLoginError('Hatalı şifre girdiniz.');
      return;
    }
    const matches = students.filter((s) => normalizePhone(s.parentPhone) === pendingParentPhone);
    setLoggedParentPhone(pendingParentPhone);
    setSelectedParentStudentId(matches[0]?.id || '');
    setParentAuthStep('phone');
    setParentPhoneInput('');
    setParentPasswordInput('');
    setParentLoginError('');
    showToast('Hoş geldiniz, ' + (matches[0]?.parentName || 'Veli'));
  };

  const handleParentLogout = () => {
    setLoggedParentPhone('');
    setSelectedParentStudentId('');
    setParentAuthStep('phone');
    setPendingParentPhone('');
    setParentPhoneInput('');
    setParentPasswordInput('');
    setParentConfirmPassword('');
    setParentLoginError('');
    showToast('Veli oturumu kapatıldı.');
  };

  // ==================== CRUD İŞLEMLERİ ====================
  const handleSaveGroup = (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      name: f.name.value,
      ageRange: f.ageRange.value,
      days: f.days.value,
      time: f.time.value,
      location: f.location.value
    };
    if (groupModal.data) {
      setGroups((prev) =>
        prev.map((g) => (g.id === groupModal.data.id ? { ...payload, id: g.id } : g))
      );
      showToast('Grup güncellendi.');
    } else {
      setGroups((prev) => [...prev, { ...payload, id: 'grp-' + Date.now() }]);
      showToast('Yeni grup eklendi.');
    }
    setGroupModal({ open: false, data: null });
  };

  const handleDeleteGroup = (id) => {
    setGroups((prev) => prev.filter((g) => g.id !== id));
    showToast('Grup silindi.');
  };

  const handleSaveStudent = (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      name: f.name.value,
      birthYear: f.birthYear.value,
      parentName: f.parentName.value,
      parentPhone: f.parentPhone.value,
      groupId: f.groupId.value,
      startDate: f.startDate.value,
      monthlyFee: Number(f.monthlyFee.value) || 2500,
      photoUrl: studentPhotoPreview || ''
    };
    if (studentModal.data) {
      setStudents((prev) =>
        prev.map((s) => (s.id === studentModal.data.id ? { ...s, ...payload } : s))
      );
      showToast('Öğrenci güncellendi.');
    } else {
      const newStu = { ...payload, id: 'stu-' + Date.now(), payments: [] };
      setStudents((prev) => [...prev, newStu]);
      showToast('Yeni öğrenci kaydedildi.');
    }
    setStudentModal({ open: false, data: null });
    setStudentPhotoPreview('');
  };

  const handleDeleteStudent = (id) => {
    setStudents((prev) => prev.filter((s) => s.id !== id));
    showToast('Öğrenci silindi.');
  };

  const handleRecordPayment = (studentId) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        const count = (s.payments || []).length + 1;
        return {
          ...s,
          payments: [
            ...(s.payments || []),
            {
              id: 'pay-' + Date.now(),
              date: todayISO(),
              amount: Number(s.monthlyFee) || 2500,
              note: count + '. Dönem Aidatı'
            }
          ]
        };
      })
    );
    showToast('Aidat ödemesi işlendi (30 gün yenilendi).');
  };

  const handleDeletePayment = (studentId, paymentId) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        return {
          ...s,
          payments: (s.payments || []).filter((p) => p.id !== paymentId)
        };
      })
    );
    setHistoryModalStudent((prev) => {
      if (!prev || prev.id !== studentId) return prev;
      return {
        ...prev,
        payments: (prev.payments || []).filter((p) => p.id !== paymentId)
      };
    });
    showToast('Aidat ödemesi silindi ve kasa/özet anında güncellendi.');
  };

  const handleAddCashTransaction = (e) => {
    e.preventDefault();
    const f = e.target;
    const newTx = {
      id: 'tx-' + Date.now(),
      type: f.type.value, // 'income' | 'expense'
      category: f.category.value,
      amount: Number(f.amount.value) || 0,
      date: f.date.value || todayISO(),
      note: f.note.value.trim()
    };
    setCashTransactions((prev) => [newTx, ...prev]);
    f.reset();
    showToast(newTx.type === 'expense' ? 'Gider kaydedildi.' : 'Ekstra gelir kaydedildi.');
  };

  const handleDeleteCashTransaction = (id) => {
    setCashTransactions((prev) => prev.filter((tx) => tx.id !== id));
    showToast('Kasa kaydı silindi.');
  };

  const handleSaveCoach = (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      name: f.name.value,
      role: f.role.value,
      license: f.license.value,
      phone: f.phone.value,
      photoUrl: coachPhotoPreview || ''
    };
    if (coachModal.data) {
      setCoaches((prev) =>
        prev.map((c) => (c.id === coachModal.data.id ? { ...payload, id: c.id } : c))
      );
      showToast('Antrenör güncellendi.');
    } else {
      setCoaches((prev) => [...prev, { ...payload, id: 'cch-' + Date.now() }]);
      showToast('Yeni antrenör eklendi.');
    }
    setCoachModal({ open: false, data: null });
    setCoachPhotoPreview('');
  };

  const handleDeleteCoach = (id) => {
    setCoaches((prev) => prev.filter((c) => c.id !== id));
    showToast('Antrenör silindi.');
  };

  const handleSaveSponsor = (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      name: f.name.value,
      tier: f.tier.value,
      website: f.website.value.trim(),
      logoUrl: sponsorLogoPreview || ''
    };
    if (sponsorModal.data) {
      setSponsors((prev) =>
        prev.map((sp) => (sp.id === sponsorModal.data.id ? { ...payload, id: sp.id } : sp))
      );
      showToast('Sponsor güncellendi.');
    } else {
      setSponsors((prev) => [...prev, { ...payload, id: 'spn-' + Date.now() }]);
      showToast('Yeni sponsor eklendi.');
    }
    setSponsorModal({ open: false, data: null });
    setSponsorLogoPreview('');
  };

  const handleDeleteSponsor = (id) => {
    setSponsors((prev) => prev.filter((sp) => sp.id !== id));
    showToast('Sponsor silindi.');
  };

  const handleSaveAdmin = (e) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      fullName: f.fullName.value.trim(),
      username: f.username.value.trim(),
      password: f.password.value
    };
    if (adminModal.data) {
      const updated = { ...payload, id: adminModal.data.id };
      setAdmins((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      if (currentAdmin?.id === updated.id) setCurrentAdmin(updated);
      showToast('Yönetici bilgileri güncellendi.');
    } else {
      setAdmins((prev) => [...prev, { ...payload, id: 'adm-' + Date.now() }]);
      showToast('Yeni yönetici eklendi.');
    }
    setAdminModal({ open: false, data: null });
  };

  const handleDeleteAdmin = (id) => {
    if (admins.length <= 1) {
      showToast('En az bir yönetici kalmalıdır.');
      return;
    }
    setAdmins((prev) => prev.filter((a) => a.id !== id));
    showToast('Yönetici silindi.');
  };

  const handleAddAnnouncement = (e) => {
    e.preventDefault();
    const f = e.target;
    setAnnouncements((prev) => [
      { id: 'ann-' + Date.now(), title: f.title.value, content: f.content.value, date: todayISO() },
      ...prev
    ]);
    f.reset();
    showToast('Duyuru yayınlandı.');
  };

  const handleSaveBank = (e) => {
    e.preventDefault();
    const f = e.target;
    setBankInfo({
      bankName: f.bankName.value,
      accountHolder: f.accountHolder.value,
      iban: f.iban.value,
      note: f.note.value
    });
    showToast('Banka bilgileri kaydedildi.');
  };

  const handleSaveSiteSettings = (e) => {
    e.preventDefault();
    const f = e.target;
    const rawPoints = f.missionPoints.value
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSiteSettings((prev) => ({
      ...prev,
      academyName: f.academyName.value.trim(),
      tagline: f.tagline.value.trim(),
      seasonBadge: f.seasonBadge.value.trim(),
      phone1: f.phone1.value.trim(),
      phone1Label: f.phone1Label.value.trim(),
      phone2: f.phone2.value.trim(),
      phone2Label: f.phone2Label.value.trim(),
      whatsapp1: f.whatsapp1.value.replace(/\D/g, ''),
      whatsapp2: f.whatsapp2.value.replace(/\D/g, ''),
      address: f.address.value.trim(),
      mapUrl: f.mapUrl.value.trim(),
      instagram: f.instagram.value.trim()
    }));

    setMission({
      title: f.missionTitle.value.trim(),
      subtitle: f.missionSubtitle.value.trim(),
      points: rawPoints.length > 0 ? rawPoints : DEFAULT_MISSION.points
    });

    showToast('Ana sayfa, logo ve iletişim ayarları kaydedildi.');
  };

  const handleSendMessage = (e, source, studentId = null) => {
    e.preventDefault();
    const f = e.target;
    const newMsg = {
      id: 'msg-' + Date.now(),
      source,
      senderName: f.senderName.value,
      senderPhone: f.senderPhone?.value || '',
      studentId,
      text: f.text.value,
      reply: '',
      date: todayISO()
    };
    setMessages((prev) => [newMsg, ...prev]);
    f.reset();
    showToast('Mesajınız yönetime iletildi.');
  };

  const handleReplyMessage = (id, replyText) => {
    if (!replyText.trim()) return;
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, reply: replyText.trim() } : m))
    );
    showToast('Yanıt gönderildi.');
  };

  const handleCreatePaymentNotification = (e, studentId) => {
    e.preventDefault();
    const f = e.target;
    const payload = {
      id: 'pnot-' + Date.now(),
      studentId,
      amount: Number(f.amount.value) || 2500,
      date: f.date.value || todayISO(),
      note: f.note.value,
      status: 'pending',
      adminNote: '',
      createdAt: todayISO()
    };
    setPaymentNotifications((prev) => [payload, ...prev]);
    f.reset();
    showToast('Ödeme bildiriminiz alındı. Yönetici onayı bekleniyor.');
  };

  const handleApproveNotification = (notif) => {
    setPaymentNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, status: 'approved', adminNote: 'Onaylandı' } : n))
    );
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== notif.studentId) return s;
        const count = (s.payments || []).length + 1;
        return {
          ...s,
          payments: [
            ...(s.payments || []),
            {
              id: 'pay-' + Date.now(),
              date: notif.date || todayISO(),
              amount: Number(notif.amount) || 2500,
              note: notif.note || count + '. Dönem Aidatı (Bildirim)'
            }
          ]
        };
      })
    );
    showToast('Ödeme onaylandı ve öğrencinin aidatı 30 gün yenilendi.');
  };

  const handleRejectNotification = (notif) => {
    setPaymentNotifications((prev) =>
      prev.map((n) =>
        n.id === notif.id ? { ...n, status: 'rejected', adminNote: 'Dekont/bilgi uyuşmadı' } : n
      )
    );
    showToast('Ödeme bildirimi reddedildi.');
  };

  const copyIban = () => {
    navigator.clipboard?.writeText(bankInfo.iban);
    showToast('IBAN panoya kopyalandı.');
  };

  // ==================== DİNAMİK FİNANS & ÖZET FORMÜLLERİ ====================
  const overdueStudents = students.filter((s) => getStudentFeeStatus(s).isOverdue);
  const pendingNotifications = paymentNotifications.filter((n) => n.status === 'pending');

  // Otomatik Aidat Geliri: Sadece students[].payments içindeki silinmemiş kayıtların toplamı
  const totalCollected = students.reduce(
    (sum, s) => sum + (s.payments || []).reduce((pSum, p) => pSum + (Number(p.amount) || 0), 0),
    0
  );

  // Manuel Ekstra Gelirler ve Giderler
  const totalExtraIncome = cashTransactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

  const totalExpense = cashTransactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

  const totalIncomeAll = totalCollected + totalExtraIncome;
  const netBalance = totalIncomeAll - totalExpense;

  const expectedMonthlyTotal = students.reduce(
    (sum, s) => sum + (Number(s.monthlyFee) || 2500),
    0
  );
  const overdueTotalAmount = overdueStudents.reduce(
    (sum, s) => sum + (Number(s.monthlyFee) || 2500),
    0
  );
  const filteredStudents =
    selectedGroupFilter === 'all'
      ? students
      : students.filter((s) => s.groupId === selectedGroupFilter);
  const selectedStudent =
    parentStudents.find((s) => s.id === selectedParentStudentId) || parentStudents[0] || null;

  const fatihWaNumber = siteSettings.whatsapp2 || '90' + normalizePhone(siteSettings.phone2);
  const demirWaNumber = siteSettings.whatsapp1 || '90' + normalizePhone(siteSettings.phone1);

  const heroSlides = [
    {
      num: '01',
      tag: 'Eğitim',
      title: 'Yaş Grubuna Özel Bilimsel Program',
      desc: '6–13 yaş arası her öğrencimiz için temel teknik, pas, şut, top kontrolü ve oyun zekası odaklı antrenman planı.'
    },
    {
      num: '02',
      tag: 'Tesis',
      title: 'Metropol Halısaha Kapalı Tesis',
      desc: 'Üniversite Yolu üzeri Metropol Halısaha’da soğuk, yağmur ve kardan etkilenmeden dört mevsim güvenli eğitim.'
    },
    {
      num: '03',
      tag: 'Servis',
      title: 'Güvenli & Adres Takipli Servis',
      desc: 'Talep eden velilerimiz için gidiş-dönüş planlı servis desteğiyle çocuklarımız antrenmana güvenle ulaşır.'
    },
    {
      num: '04',
      tag: 'Gelişim',
      title: 'Disiplin & Birebir Takip',
      desc: 'Cumartesi - Pazar 1 saat 15 dakikalık antrenmanlarla özgüven, koordinasyon ve takım oyunu gelişimi.'
    }
  ];

  const currentSlide = heroSlides[activeSlide];

  return (
    <div
      className={
        'min-h-screen font-sans flex flex-col transition-colors duration-300 ' +
        (darkMode ? 's2m-dark bg-[#09090b] text-white' : 'bg-[#f5f5f7] text-[#0f0f10]')
      }
    >
      <style>{`
        .s2m-dark .bg-white {
          background-color: #18181b !important;
          color: #f4f4f5 !important;
        }
        .s2m-dark .bg-neutral-50 {
          background-color: #121215 !important;
          color: #f4f4f5 !important;
        }
        .s2m-dark .border-neutral-200,
        .s2m-dark .border-neutral-300 {
          border-color: #27272a !important;
        }
        .s2m-dark .text-neutral-600,
        .s2m-dark .text-neutral-500 {
          color: #a1a1aa !important;
        }
        .s2m-dark input,
        .s2m-dark textarea,
        .s2m-dark select {
          background-color: #09090b !important;
          color: #ffffff !important;
          border-color: #3f3f46 !important;
        }
        @keyframes s2mGlow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.45); }
          50% { box-shadow: 0 0 20px 4px rgba(220, 38, 38, 0.65); }
        }
        .s2m-glow { animation: s2mGlow 2.2s ease-in-out infinite; }
        @keyframes s2mMarquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .s2m-marquee {
          display: flex;
          width: max-content;
          animation: s2mMarquee 22s linear infinite;
        }
        @keyframes s2mProgress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        .s2m-progress {
          animation: s2mProgress 4.5s linear forwards;
        }
        @keyframes s2mFadeUp {
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .s2m-fade-up {
          animation: s2mFadeUp 0.4s ease-out;
        }
      `}</style>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-24 right-5 z-50 bg-[#0f0f10] text-white px-5 py-3 rounded-2xl shadow-xl border border-[#dc2626] flex items-center gap-2 text-sm font-bold">
          <CheckCircle className="w-4 h-4 text-[#dc2626]" />
          {toast}
        </div>
      )}

      {/* ÜST MENÜ */}
      <header className="sticky top-0 z-40 bg-[#0f0f10] text-white border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <button
            onClick={() => setView('home')}
            className="flex items-center gap-2.5 text-left"
          >
            {siteSettings.logoUrl ? (
              <img
                src={siteSettings.logoUrl}
                alt={siteSettings.academyName}
                className="w-10 h-10 rounded-xl object-contain bg-white p-0.5 shadow-lg"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#dc2626] flex items-center justify-center font-black text-sm tracking-tight shadow-lg">
                2M
              </div>
            )}
            <div className="leading-tight">
              <div className="font-black text-sm sm:text-base tracking-wide">
                {siteSettings.academyName}
              </div>
              <div className="text-[10px] text-neutral-400 uppercase tracking-widest">
                {siteSettings.tagline}
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setDarkMode((prev) => !prev)}
              title={darkMode ? 'Açık Moda Geç' : 'Gece Moduna Geç'}
              className="p-2 rounded-xl text-neutral-300 hover:bg-neutral-800 hover:text-white transition-all"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setView('home')}
              className={
                'px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ' +
                (view === 'home'
                  ? 'bg-[#dc2626] text-white'
                  : 'text-neutral-300 hover:bg-neutral-800')
              }
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Ana Sayfa</span>
            </button>
            <button
              onClick={() => setView('parent')}
              className={
                'px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ' +
                (view === 'parent'
                  ? 'bg-[#dc2626] text-white'
                  : 'text-neutral-300 hover:bg-neutral-800')
              }
            >
              <UserCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Veli Paneli</span>
            </button>
            <button
              onClick={() => setView('admin')}
              className={
                'px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ' +
                (view === 'admin'
                  ? 'bg-[#dc2626] text-white'
                  : 'text-neutral-300 hover:bg-neutral-800')
              }
            >
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Yönetici</span>
            </button>
          </nav>
        </div>
      </header>

      {/* ==================== ANA SAYFA ==================== */}
      {view === 'home' && (
        <main className="flex-1">
          {/* Hero */}
          <section className="bg-[#0f0f10] text-white py-16 sm:py-24 relative overflow-hidden">
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#dc2626]/20 rounded-full blur-3xl pointer-events-none" />
            <div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-10 items-center relative">
              <div className="space-y-6">
                <span className="s2m-glow inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#dc2626]/20 border border-[#dc2626]/60 text-red-300 text-xs font-black uppercase tracking-wider">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#dc2626]" />
                  </span>
                  <Calendar className="w-3.5 h-3.5" /> {siteSettings.seasonBadge}
                </span>

                <h1 className="text-4xl sm:text-5xl font-black leading-tight tracking-tight">
                  {mission.title}
                </h1>

                <p className="text-neutral-300 text-base sm:text-lg leading-relaxed">
                  {mission.subtitle}
                </p>

                {/* Canlı Geri Sayım Sayacı */}
                {!countdown.started ? (
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-black uppercase tracking-widest text-neutral-400">
                      Yeni Sezon Başlangıcına Kalan Süre
                    </div>
                    <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-md">
                      {[
                        { label: 'Gün', value: countdown.days },
                        { label: 'Saat', value: countdown.hours },
                        { label: 'Dakika', value: countdown.minutes },
                        { label: 'Saniye', value: countdown.seconds }
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3 text-center"
                        >
                          <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
                            {String(item.value).padStart(2, '0')}
                          </div>
                          <div className="text-[10px] font-bold uppercase text-neutral-400 mt-0.5">
                            {item.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-black">
                    <CheckCircle className="w-4 h-4" /> Yeni Sezon Başladı!
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={() => setView('parent')}
                    className="px-6 py-3 rounded-2xl bg-[#dc2626] hover:bg-red-700 text-white font-black text-sm transition-all shadow-lg"
                  >
                    Veli Paneli
                  </button>
                  <a
                    href="#iletisim"
                    className="px-6 py-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-sm transition-all"
                  >
                    Ön Kayıt & İletişim
                  </a>
                </div>
              </div>

              <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Trophy className="w-8 h-8 text-[#dc2626]" />
                    <div>
                      <div className="text-[11px] text-neutral-400 font-bold uppercase tracking-widest">
                        Öne Çıkanlar
                      </div>
                      <div className="text-lg font-black">
                        {currentSlide.num} / 04 • {currentSlide.tag}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    {heroSlides.map((sl, i) => (
                      <button
                        key={sl.num}
                        type="button"
                        onClick={() => setActiveSlide(i)}
                        className={
                          'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all ' +
                          (activeSlide === i
                            ? 'bg-[#dc2626] text-white'
                            : 'bg-neutral-800 text-neutral-400 hover:text-white')
                        }
                      >
                        {sl.num}
                      </button>
                    ))}
                  </div>
                </div>

                <div key={activeSlide} className="s2m-fade-up min-h-[116px] space-y-2">
                  <h3 className="text-2xl font-black text-white">{currentSlide.title}</h3>
                  <p className="text-sm text-neutral-300 leading-relaxed">{currentSlide.desc}</p>
                </div>

                <div className="space-y-3">
                  <div className="h-1 w-full bg-neutral-800 rounded-full overflow-hidden">
                    <div key={activeSlide} className="h-full bg-[#dc2626] s2m-progress" />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-neutral-400 font-bold">
                    <span>Üniversite Yolu üzeri Metropol Halısaha</span>
                    <span>Otomatik Geçiş</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Kırmızı Akan Bilgi Şeridi (Marquee) */}
          <div className="bg-[#dc2626] text-white py-3 overflow-hidden border-y border-red-700">
            <div className="s2m-marquee flex items-center gap-8 text-xs sm:text-sm font-black uppercase tracking-widest whitespace-nowrap">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center gap-8">
                  <span>• 6–13 YAŞ FUTBOL OKULU</span>
                  <span>• ÜNİVERSİTE YOLU ÜZERİ METROPOL HALISAHA</span>
                  <span>• HAFTA SONU ANTRENMAN (KIŞ 11:45–13:00)</span>
                  <span>• SERVİS İMKANI</span>
                  <span>• SEZON AÇILIŞI: 9 OCAK 2027 CUMARTESİ 11:45</span>
                  <span>• SİVAS 2M FUTBOL OKULU</span>
                </div>
              ))}
            </div>
          </div>

          {/* Gruplar */}
          <section className="max-w-7xl mx-auto px-4 py-16">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-[#dc2626] text-xs font-black uppercase tracking-widest">
                Programımız
              </span>
              <h2 className="text-3xl sm:text-4xl font-black mt-1">Yaş Grupları & Saatler</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {groups.map((g) => (
                <div
                  key={g.id}
                  className="bg-white rounded-3xl p-6 border border-neutral-200 shadow-sm hover:border-[#dc2626] transition-all"
                >
                  <span className="px-3 py-1 rounded-full bg-red-50 text-[#dc2626] text-xs font-black">
                    {g.ageRange}
                  </span>
                  <h3 className="text-xl font-black mt-3">{g.name}</h3>
                  <div className="mt-4 space-y-2 text-sm text-neutral-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#dc2626]" />
                      {g.days}
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#dc2626]" />
                      {g.time}
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#dc2626]" />
                      {g.location}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Antrenör Kadromuz */}
          <section className="max-w-7xl mx-auto px-4 pb-16">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-[#dc2626] text-xs font-black uppercase tracking-widest">
                Eğitmenlerimiz
              </span>
              <h2 className="text-3xl sm:text-4xl font-black mt-1">Antrenör Kadromuz</h2>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {coaches.map((coach) => (
                <div
                  key={coach.id}
                  className="bg-white rounded-3xl p-6 border border-neutral-200 shadow-sm flex items-center gap-4"
                >
                  {coach.photoUrl ? (
                    <img
                      src={coach.photoUrl}
                      alt={coach.name}
                      className="w-16 h-16 rounded-2xl object-cover border border-neutral-200 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-[#0f0f10] text-white flex items-center justify-center font-black text-xl shrink-0">
                      {coach.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase text-[#dc2626]">
                      {coach.role}
                    </span>
                    <div className="font-black text-lg truncate">{coach.name}</div>
                    {coach.license && (
                      <div className="text-xs text-neutral-500">{coach.license}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Sponsorlarımız */}
          {sponsors.length > 0 && (
            <section className="bg-white border-t border-neutral-200 py-14">
              <div className="max-w-7xl mx-auto px-4">
                <div className="text-center max-w-2xl mx-auto mb-10">
                  <span className="text-[#dc2626] text-xs font-black uppercase tracking-widest">
                    Destekçilerimiz
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-black mt-1">Sponsorlarımız</h2>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                  {sponsors.map((sp) => (
                    <div
                      key={sp.id}
                      className="bg-neutral-50 rounded-2xl p-5 border border-neutral-200 flex flex-col items-center text-center gap-3 hover:border-[#dc2626] transition-all"
                    >
                      {sp.logoUrl ? (
                        <img
                          src={sp.logoUrl}
                          alt={sp.name}
                          className="w-16 h-16 rounded-xl object-contain bg-white border border-neutral-200 p-1"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-[#0f0f10] text-white flex items-center justify-center">
                          <Handshake className="w-7 h-7 text-[#dc2626]" />
                        </div>
                      )}
                      <div>
                        <span className="text-[10px] font-black uppercase text-[#dc2626]">
                          {sp.tier}
                        </span>
                        <div className="font-black text-sm mt-0.5">{sp.name}</div>
                      </div>
                      {sp.website && (
                        <a
                          href={sp.website.startsWith('http') ? sp.website : 'https://' + sp.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-bold text-neutral-600 hover:text-[#dc2626] inline-flex items-center gap-1"
                        >
                          Ziyaret Et <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* İletişim & Mesaj Formu */}
          <section id="iletisim" className="max-w-7xl mx-auto px-4 py-16">
            <div className="grid lg:grid-cols-2 gap-8">
              <div className="bg-[#0f0f10] text-white rounded-3xl p-8 space-y-6">
                <h2 className="text-3xl font-black">İletişim & Tesis</h2>
                <p className="text-neutral-300 text-sm">
                  Kayıt, antrenman saatleri ve tüm sorularınız için bize doğrudan ulaşabilir veya yandaki formdan mesaj gönderebilirsiniz.
                </p>
                <div className="space-y-3 text-sm">
                  {/* Muhammed Fatih Turgut (Birincil WhatsApp) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-neutral-900">
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-[#dc2626] shrink-0" />
                      <span>
                        {siteSettings.phone2} ({siteSettings.phone2Label})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={'tel:' + (siteSettings.phone2 || '').replace(/\s+/g, '')}
                        className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold"
                      >
                        Ara
                      </a>
                      <a
                        href={'https://wa.me/' + fatihWaNumber}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>

                  {/* Muhammed Demir */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-neutral-900">
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-[#dc2626] shrink-0" />
                      <span>
                        {siteSettings.phone1} ({siteSettings.phone1Label})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={'tel:' + (siteSettings.phone1 || '').replace(/\s+/g, '')}
                        className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold"
                      >
                        Ara
                      </a>
                      <a
                        href={'https://wa.me/' + demirWaNumber}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>

                  {/* Adres + Yol Tarifi */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-neutral-900">
                    <div className="flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-[#dc2626] shrink-0" />
                      <span>{siteSettings.address}</span>
                    </div>
                    <a
                      href={siteSettings.mapUrl || 'https://maps.app.goo.gl/LXmpiTzgv6hocpjK6'}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#dc2626] hover:bg-red-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Yol Tarifi Al
                    </a>
                  </div>

                  <a
                    href={'https://instagram.com/' + (siteSettings.instagram || '').replace('@', '')}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 p-3 rounded-xl bg-neutral-900 hover:bg-neutral-800"
                  >
                    <Instagram className="w-5 h-5 text-[#dc2626] shrink-0" />
                    <span>{siteSettings.instagram}</span>
                  </a>
                </div>
              </div>

              <form
                onSubmit={(e) => handleSendMessage(e, 'Ana Sayfa')}
                className="bg-white rounded-3xl p-8 border border-neutral-200 shadow-sm space-y-4"
              >
                <h3 className="text-2xl font-black">Bize Mesaj Yazın</h3>
                <input
                  name="senderName"
                  required
                  placeholder="Adınız Soyadınız"
                  className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm"
                />
                <input
                  name="senderPhone"
                  required
                  placeholder="Telefon Numaranız"
                  className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm"
                />
                <textarea
                  name="text"
                  required
                  rows={4}
                  placeholder="Sorunuz veya ön kayıt talebiniz..."
                  className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#dc2626] hover:bg-red-700 text-white font-black text-sm flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" /> Mesaj Gönder
                </button>
              </form>
            </div>
          </section>

          {/* Sıkça Sorulan Sorular (SSS) */}
          <section className="max-w-4xl mx-auto px-4 pb-16">
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="text-[#dc2626] text-xs font-black uppercase tracking-widest">
                Merak Edilenler
              </span>
              <h2 className="text-3xl font-black mt-1">Sıkça Sorulan Sorular</h2>
            </div>
            <div className="space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-neutral-200 overflow-hidden transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left font-black text-sm sm:text-base"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-[#dc2626] shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-neutral-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-neutral-600 leading-relaxed border-t border-neutral-200 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Footer */}
          <footer className="bg-[#0f0f10] text-white border-t border-neutral-800 py-10">
            <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {siteSettings.logoUrl ? (
                  <img
                    src={siteSettings.logoUrl}
                    alt={siteSettings.academyName}
                    className="w-10 h-10 rounded-xl object-contain bg-white p-0.5"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-[#dc2626] flex items-center justify-center font-black text-sm">
                    2M
                  </div>
                )}
                <div>
                  <div className="font-black text-lg">{siteSettings.academyName}</div>
                  <div className="text-xs text-neutral-400">
                    {sponsors.length > 0
                      ? 'Sponsor: ' + sponsors.map((s) => s.name).join(', ')
                      : 'Sivas’ın Gelişim Odaklı Futbol Okulu'}
                  </div>
                </div>
              </div>
              <div className="text-xs text-neutral-500">
                © {new Date().getFullYear()} {siteSettings.academyName}
              </div>
            </div>
          </footer>
        </main>
      )}

      {/* ==================== VELİ PANELİ ==================== */}
      {view === 'parent' && (
        <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8 space-y-6">
          {!loggedParentPhone || parentStudents.length === 0 ? (
            <div className="max-w-md mx-auto mt-10 bg-white rounded-3xl p-8 border border-neutral-200 shadow-lg space-y-5">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#dc2626] text-white flex items-center justify-center">
                  {parentAuthStep === 'phone' ? (
                    <Phone className="w-7 h-7" />
                  ) : (
                    <Lock className="w-7 h-7" />
                  )}
                </div>
                <h1 className="text-2xl font-black">
                  {parentAuthStep === 'phone' && 'Veli Girişi'}
                  {parentAuthStep === 'set_password' && 'Şifre Oluştur'}
                  {parentAuthStep === 'enter_password' && 'Şifre Giriniz'}
                </h1>
                <p className="text-xs text-neutral-500">
                  {parentAuthStep === 'phone' &&
                    'Sadece kendi çocuğunuzu görmek için kayıtlı telefon numaranızı giriniz.'}
                  {parentAuthStep === 'set_password' &&
                    'İlk girişiniz olduğu için lütfen en az 4 karakterli kişisel bir şifre belirleyin.'}
                  {parentAuthStep === 'enter_password' &&
                    'Devam etmek için daha önce belirlediğiniz şifreyi giriniz.'}
                </p>
              </div>

              {parentAuthStep === 'phone' && (
                <form onSubmit={handleParentLogin} className="space-y-3">
                  <input
                    value={parentPhoneInput}
                    onChange={(e) => setParentPhoneInput(e.target.value)}
                    required
                    placeholder="Telefon Numaranız (05XX XXX XX XX)"
                    className="w-full px-4 py-3 rounded-xl border text-sm"
                  />
                  {parentLoginError && (
                    <div className="text-xs text-red-600 font-bold">{parentLoginError}</div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0f0f10] hover:bg-[#dc2626] text-white font-black text-sm transition-colors"
                  >
                    Devam Et
                  </button>
                </form>
              )}

              {parentAuthStep === 'set_password' && (
                <form onSubmit={handleParentSetPassword} className="space-y-3">
                  <input
                    type="password"
                    value={parentPasswordInput}
                    onChange={(e) => setParentPasswordInput(e.target.value)}
                    required
                    placeholder="Yeni Şifreniz (en az 4 karakter)"
                    className="w-full px-4 py-3 rounded-xl border text-sm"
                  />
                  <input
                    type="password"
                    value={parentConfirmPassword}
                    onChange={(e) => setParentConfirmPassword(e.target.value)}
                    required
                    placeholder="Yeni Şifreniz (Tekrar)"
                    className="w-full px-4 py-3 rounded-xl border text-sm"
                  />
                  {parentLoginError && (
                    <div className="text-xs text-red-600 font-bold">{parentLoginError}</div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#dc2626] hover:bg-red-700 text-white font-black text-sm transition-colors"
                  >
                    Şifreyi Kaydet ve Giriş Yap
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setParentAuthStep('phone');
                      setParentLoginError('');
                    }}
                    className="w-full py-2 text-xs font-bold text-neutral-500 hover:text-neutral-800"
                  >
                    Farklı numara gir
                  </button>
                </form>
              )}

              {parentAuthStep === 'enter_password' && (
                <form onSubmit={handleParentVerifyPassword} className="space-y-3">
                  <input
                    type="password"
                    value={parentPasswordInput}
                    onChange={(e) => setParentPasswordInput(e.target.value)}
                    required
                    placeholder="Şifreniz"
                    className="w-full px-4 py-3 rounded-xl border text-sm"
                  />
                  {parentLoginError && (
                    <div className="text-xs text-red-600 font-bold">{parentLoginError}</div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0f0f10] hover:bg-[#dc2626] text-white font-black text-sm transition-colors"
                  >
                    Giriş Yap
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setParentAuthStep('phone');
                      setParentLoginError('');
                    }}
                    className="w-full py-2 text-xs font-bold text-neutral-500 hover:text-neutral-800"
                  >
                    Farklı numara gir
                  </button>
                </form>
              )}
            </div>
          ) : (
            <>
              <div className="bg-[#0f0f10] text-white rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[#dc2626] text-xs font-black uppercase">Veli Portalı</span>
                  <h1 className="text-2xl font-black">Öğrenci Aidat & Antrenman Takibi</h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {parentStudents.length > 1 && (
                    <select
                      value={selectedStudent?.id || ''}
                      onChange={(e) => setSelectedParentStudentId(e.target.value)}
                      className="px-4 py-2.5 rounded-xl bg-neutral-900 border border-neutral-700 text-sm font-bold text-white"
                    >
                      {parentStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    onClick={handleParentLogout}
                    className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-[#dc2626] text-xs font-bold flex items-center gap-1.5"
                  >
                    <LogOut className="w-4 h-4" /> Çıkış Yap
                  </button>
                  <a
                    href={
                      'https://wa.me/' +
                      fatihWaNumber +
                      '?text=' +
                      encodeURIComponent(
                        'Merhaba Fatih Hocam, ' +
                          (selectedStudent?.name || 'öğrencimiz') +
                          ' hakkında bilgi/dekont iletmek istiyorum.'
                      )
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-bold flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" /> Hızlı WhatsApp
                  </a>
                </div>
              </div>

              {selectedStudent && (() => {
                const fee = getStudentFeeStatus(selectedStudent);
                const grp = groups.find((g) => g.id === selectedStudent.groupId);
                const stuNotifs = paymentNotifications.filter(
                  (n) => n.studentId === selectedStudent.id
                );
                const stuMessages = messages.filter(
                  (m) => m.studentId === selectedStudent.id
                );

                return (
                  <div className="space-y-6">
                    {/* Öğrenci Kartı + Fotoğraf Ekleme / Değiştirme */}
                    <div className="bg-white rounded-3xl p-6 border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        {selectedStudent.photoUrl ? (
                          <img
                            src={selectedStudent.photoUrl}
                            alt={selectedStudent.name}
                            className="w-16 h-16 rounded-2xl object-cover border border-neutral-200"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-2xl bg-[#0f0f10] text-white flex items-center justify-center font-black text-xl">
                            {selectedStudent.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="text-xl font-black">{selectedStudent.name}</div>
                          <div className="text-xs text-neutral-500">
                            Veli: <b>{selectedStudent.parentName}</b> • {selectedStudent.parentPhone}
                          </div>
                          {selectedStudent.birthYear && (
                            <div className="text-[11px] text-neutral-400 mt-0.5">
                              Doğum Yılı: <b>{selectedStudent.birthYear}</b>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        <label className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors">
                          <Camera className="w-3.5 h-3.5 text-[#dc2626]" />
                          {selectedStudent.photoUrl ? 'Fotoğrafı Değiştir' : 'Fotoğraf Ekle'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handlePhotoFileChange(e, (url) => {
                                setStudents((prev) =>
                                  prev.map((s) =>
                                    s.id === selectedStudent.id ? { ...s, photoUrl: url } : s
                                  )
                                );
                                showToast('Öğrenci fotoğrafı güncellendi.');
                              })
                            }
                            className="hidden"
                          />
                        </label>
                        <span
                          className={
                            'px-3 py-1.5 rounded-full text-xs font-black ' +
                            (fee.isOverdue
                              ? 'bg-red-100 text-red-700'
                              : fee.isUpcoming
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-700')
                          }
                        >
                          {fee.isOverdue
                            ? 'Aidat Gecikti (' + Math.abs(fee.daysLeft) + ' gün)'
                            : fee.isUpcoming
                            ? 'Aidat Yaklaşıyor (' + fee.daysLeft + ' gün kaldı)'
                            : 'Aidat Güncel (' + fee.daysLeft + ' gün kaldı)'}
                        </span>
                      </div>
                    </div>

                    {/* Aidat Durumu & Ödenen Dönemler */}
                    <div className="bg-white rounded-3xl p-6 border border-neutral-200 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <h2 className="font-black text-lg flex items-center gap-2">
                          <CreditCard className="w-5 h-5 text-[#dc2626]" /> Aidat Durumu & Geçmişi
                        </h2>
                        <span
                          className={
                            'px-3 py-1 rounded-full text-xs font-black self-start sm:self-auto ' +
                            (fee.isOverdue
                              ? 'bg-red-100 text-red-700'
                              : fee.isUpcoming
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-700')
                          }
                        >
                          {fee.isOverdue
                            ? 'Ödeme Gecikti'
                            : fee.isUpcoming
                            ? 'Yeni Aidat Yaklaşıyor'
                            : 'Bu Dönem Ödendi'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                          <div className="text-[11px] font-bold text-neutral-500">Ödenen Dönem</div>
                          <div className="text-xl font-black text-emerald-600 mt-0.5">
                            {fee.paidCount} Ay
                          </div>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                          <div className="text-[11px] font-bold text-neutral-500">Aylık Aidat</div>
                          <div className="text-xl font-black mt-0.5">
                            {(selectedStudent.monthlyFee || 2500).toLocaleString('tr-TR')} ₺
                          </div>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                          <div className="text-[11px] font-bold text-neutral-500">Sonraki Ödeme Tarihi</div>
                          <div className="text-base sm:text-lg font-black mt-0.5">
                            {formatDateTR(fee.currentDueDate)}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                          <div className="text-[11px] font-bold text-neutral-500">Kalan Süre</div>
                          <div
                            className={
                              'text-xl font-black mt-0.5 ' +
                              (fee.isOverdue
                                ? 'text-red-600'
                                : fee.isUpcoming
                                ? 'text-amber-600'
                                : 'text-emerald-600')
                            }
                          >
                            {fee.isOverdue
                              ? Math.abs(fee.daysLeft) + ' gün gecikti'
                              : fee.daysLeft + ' gün'}
                          </div>
                        </div>
                      </div>

                      {fee.isUpcoming && (
                        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-2">
                          <Clock className="w-4 h-4 shrink-0 text-amber-600" />
                          <span>
                            Bir sonraki aidat ödemenizin ({formatDateTR(fee.currentDueDate)}) zamanı yaklaşıyor. Ödemenizi yaptıktan sonra aşağıdan ödeme bildirimi gönderebilirsiniz.
                          </span>
                        </div>
                      )}

                      {fee.isOverdue && (
                        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-bold flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                          <span>
                            Aidat ödeme tarihiniz ({formatDateTR(fee.currentDueDate)}) {Math.abs(fee.daysLeft)} gün geçmiştir. Ödemenizi yaptıysanız lütfen aşağıdan bildirim oluşturun veya Hızlı WhatsApp ile dekont iletin.
                          </span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-neutral-200 space-y-2">
                        <div className="text-xs font-bold text-neutral-500">
                          Ödenen Aidat Geçmişi
                        </div>
                        {(selectedStudent.payments || []).length === 0 ? (
                          <div className="text-xs text-neutral-400">
                            Henüz işlenmiş aidat ödemesi bulunmuyor.
                          </div>
                        ) : (
                          <div className="grid sm:grid-cols-2 gap-2">
                            {selectedStudent.payments.map((p) => (
                              <div
                                key={p.id}
                                className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex items-center gap-2">
                                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <div>
                                    <div className="font-bold">{p.note}</div>
                                    <div className="text-neutral-500">{formatDateTR(p.date)}</div>
                                  </div>
                                </div>
                                <span className="font-black text-emerald-700 shrink-0">
                                  {p.amount} ₺ Ödendi
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="bg-white rounded-3xl p-6 border border-neutral-200 space-y-3">
                        <h2 className="font-black text-lg flex items-center gap-2">
                          <Calendar className="w-5 h-5 text-[#dc2626]" /> Antrenman Bilgileri
                        </h2>
                        {grp ? (
                          <div className="space-y-2 text-sm">
                            <div className="font-black text-base">{grp.name} ({grp.ageRange})</div>
                            <div>Günler: <b>{grp.days}</b></div>
                            <div>Saat: <b>{grp.time}</b></div>
                            <div>Tesis: <b>{grp.location}</b></div>
                          </div>
                        ) : (
                          <div className="text-sm text-neutral-500">Grup atanmamış.</div>
                        )}
                      </div>

                      <div className="bg-[#0f0f10] text-white rounded-3xl p-6 space-y-3">
                        <h2 className="font-black text-lg flex items-center gap-2">
                          <CreditCard className="w-5 h-5 text-[#dc2626]" /> Banka & IBAN Bilgileri
                        </h2>
                        <div className="text-sm space-y-1">
                          <div className="text-neutral-400">{bankInfo.bankName}</div>
                          <div className="font-bold">{bankInfo.accountHolder}</div>
                          <div className="flex items-center justify-between gap-2 bg-neutral-900 p-3 rounded-xl mt-2">
                            <span className="font-mono text-xs sm:text-sm break-all">{bankInfo.iban}</span>
                            <button
                              onClick={copyIban}
                              className="p-2 rounded-lg bg-[#dc2626] hover:bg-red-700 shrink-0"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-neutral-400 pt-1">{bankInfo.note}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="bg-white rounded-3xl p-6 border border-neutral-200 space-y-4">
                        <h2 className="font-black text-lg flex items-center gap-2">
                          <Receipt className="w-5 h-5 text-[#dc2626]" /> Ödeme Bildirimi Yap
                        </h2>
                        <form
                          onSubmit={(e) => handleCreatePaymentNotification(e, selectedStudent.id)}
                          className="space-y-3"
                        >
                          <div className="grid grid-cols-2 gap-3">
                            <input
                              name="amount"
                              type="number"
                              required
                              defaultValue={selectedStudent.monthlyFee || 2500}
                              className="w-full px-3 py-2 rounded-xl border text-sm"
                              placeholder="Tutar (TL)"
                            />
                            <input
                              name="date"
                              type="date"
                              required
                              defaultValue={todayISO()}
                              className="w-full px-3 py-2 rounded-xl border text-sm"
                            />
                          </div>
                          <input
                            name="note"
                            required
                            placeholder="Gönderen Adı / Dekont Notu"
                            className="w-full px-3 py-2 rounded-xl border text-sm"
                          />
                          <button
                            type="submit"
                            className="w-full py-2.5 rounded-xl bg-[#dc2626] text-white font-black text-sm"
                          >
                            Ödeme Bildirimi Gönder
                          </button>
                        </form>
                        {stuNotifs.length > 0 && (
                          <div className="space-y-2 pt-2 border-t">
                            {stuNotifs.map((n) => (
                              <div
                                key={n.id}
                                className="p-3 rounded-xl bg-neutral-50 border text-xs flex justify-between items-center gap-2"
                              >
                                <div>
                                  <div className="font-bold">
                                    {n.amount} ₺ • {formatDateTR(n.date)}
                                  </div>
                                  <div className="text-neutral-500">{n.note}</div>
                                </div>
                                <span
                                  className={
                                    'px-2 py-0.5 rounded-full font-black shrink-0 ' +
                                    (n.status === 'approved'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : n.status === 'rejected'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-amber-100 text-amber-700')
                                  }
                                >
                                  {n.status === 'approved'
                                    ? 'Onaylandı'
                                    : n.status === 'rejected'
                                    ? 'Reddedildi'
                                    : 'Bekliyor'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="bg-white rounded-3xl p-6 border border-neutral-200 space-y-4">
                        <h2 className="font-black text-lg flex items-center gap-2">
                          <MessageSquare className="w-5 h-5 text-[#dc2626]" /> Yönetime Mesaj Yaz
                        </h2>
                        <form
                          onSubmit={(e) => handleSendMessage(e, 'Veli Paneli', selectedStudent.id)}
                          className="space-y-3"
                        >
                          <input
                            name="senderName"
                            required
                            defaultValue={selectedStudent.parentName}
                            className="w-full px-3 py-2 rounded-xl border text-sm"
                            placeholder="Veli Adı"
                          />
                          <textarea
                            name="text"
                            required
                            rows={3}
                            placeholder="Mesajınız..."
                            className="w-full px-3 py-2 rounded-xl border text-sm"
                          />
                          <button
                            type="submit"
                            className="w-full py-2.5 rounded-xl bg-[#0f0f10] text-white font-black text-sm"
                          >
                            Mesaj Gönder
                          </button>
                        </form>
                        {stuMessages.length > 0 && (
                          <div className="space-y-2 pt-2 border-t">
                            {stuMessages.map((m) => (
                              <div key={m.id} className="p-3 rounded-xl bg-neutral-50 border text-xs space-y-1">
                                <div className="font-bold">{m.text}</div>
                                {m.reply ? (
                                  <div className="text-[#dc2626] font-bold">
                                    Yönetim Yanıtı: {m.reply}
                                  </div>
                                ) : (
                                  <div className="text-neutral-400">Yanıt bekleniyor...</div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </main>
      )}

      {/* ==================== YÖNETİCİ PANELİ ==================== */}
      {view === 'admin' && (
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
          {!currentAdmin ? (
            <div className="max-w-md mx-auto mt-10 bg-white rounded-3xl p-8 border border-neutral-200 shadow-lg space-y-5">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#dc2626] text-white flex items-center justify-center">
                  <Lock className="w-7 h-7" />
                </div>
                <h1 className="text-2xl font-black">Yönetici Girişi</h1>
              </div>
              <form onSubmit={handleAdminLogin} className="space-y-3">
                <input
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  required
                  placeholder="Kullanıcı Adı"
                  className="w-full px-4 py-3 rounded-xl border text-sm"
                />
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                  placeholder="Şifre"
                  className="w-full px-4 py-3 rounded-xl border text-sm"
                />
                {loginError && (
                  <div className="text-xs text-red-600 font-bold">{loginError}</div>
                )}
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#0f0f10] hover:bg-[#dc2626] text-white font-black text-sm transition-colors"
                >
                  Giriş Yap
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f0f10] text-white p-5 rounded-3xl">
                <div>
                  <span className="text-[#dc2626] text-xs font-black uppercase">Yönetim Paneli</span>
                  <h1 className="text-xl font-black">Hoş geldiniz, {currentAdmin.fullName}</h1>
                </div>
                <button
                  onClick={handleAdminLogout}
                  className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-[#dc2626] text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <LogOut className="w-4 h-4" /> Çıkış Yap
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'overview', label: 'Özet' },
                  { id: 'groups', label: 'Gruplar' },
                  { id: 'students', label: 'Öğrenciler & Aidat' },
                  { id: 'cash', label: 'Gelir & Gider (Kasa)' },
                  { id: 'notifications', label: 'Ödeme Bildirimleri (' + pendingNotifications.length + ')' },
                  { id: 'coaches', label: 'Antrenörler' },
                  { id: 'sponsors', label: 'Sponsorlar' },
                  { id: 'messages', label: 'Mesajlar (' + messages.length + ')' },
                  { id: 'announcements', label: 'Duyurular' },
                  { id: 'bank', label: 'Banka Bilgileri' },
                  { id: 'site', label: 'Site & Ana Sayfa' },
                  { id: 'admins', label: 'Yöneticiler' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setAdminTab(t.id)}
                    className={
                      'px-4 py-2 rounded-xl text-xs font-black transition-all ' +
                      (adminTab === t.id
                        ? 'bg-[#dc2626] text-white shadow'
                        : 'bg-white border border-neutral-200 text-neutral-700 hover:border-[#dc2626]')
                    }
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {adminTab === 'overview' && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                    <div className="text-xs font-bold text-neutral-500">Toplam Öğrenci</div>
                    <div className="text-3xl font-black mt-1">{students.length}</div>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                    <div className="text-xs font-bold text-neutral-500">Bu Ay Beklenen Ödeme</div>
                    <div className="text-3xl font-black text-blue-600 mt-1">
                      {expectedMonthlyTotal.toLocaleString('tr-TR')} ₺
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                    <div className="text-xs font-bold text-neutral-500">Aidat Tahsilatı</div>
                    <div className="text-3xl font-black text-emerald-600 mt-1">
                      {totalCollected.toLocaleString('tr-TR')} ₺
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                    <div className="text-xs font-bold text-neutral-500">Toplam Gider</div>
                    <div className="text-3xl font-black text-red-600 mt-1">
                      {totalExpense.toLocaleString('tr-TR')} ₺
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                    <div className="text-xs font-bold text-neutral-500">Net Kasa</div>
                    <div
                      className={
                        'text-3xl font-black mt-1 ' +
                        (netBalance >= 0 ? 'text-emerald-600' : 'text-[#dc2626]')
                      }
                    >
                      {netBalance.toLocaleString('tr-TR')} ₺
                    </div>
                  </div>
                </div>
              )}

              {/* GELİR & GİDER (KASA) */}
              {adminTab === 'cash' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-black flex items-center gap-2">
                        <Wallet className="w-5 h-5 text-[#dc2626]" /> Gelir & Gider (Kasa) Yönetimi
                      </h2>
                      <p className="text-xs text-neutral-500">
                        Bu bölüm yalnızca yöneticilere özeldir. Veliler göremez. Aidat silindiğinde toplam otomatik güncellenir.
                      </p>
                    </div>
                  </div>

                  {/* Canlı Formül Kartları */}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                      <div className="text-xs font-bold text-neutral-500">Otomatik Aidat Geliri</div>
                      <div className="text-2xl font-black text-emerald-600 mt-1">
                        {totalCollected.toLocaleString('tr-TR')} ₺
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                      <div className="text-xs font-bold text-neutral-500">Ekstra Gelirler</div>
                      <div className="text-2xl font-black text-blue-600 mt-1">
                        {totalExtraIncome.toLocaleString('tr-TR')} ₺
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                      <div className="text-xs font-bold text-neutral-500">Toplam Giderler</div>
                      <div className="text-2xl font-black text-red-600 mt-1">
                        {totalExpense.toLocaleString('tr-TR')} ₺
                      </div>
                    </div>
                    <div className="bg-[#0f0f10] text-white rounded-2xl p-5 border border-neutral-800">
                      <div className="text-xs font-bold text-neutral-400">Net Kasa (Gelir - Gider)</div>
                      <div
                        className={
                          'text-2xl font-black mt-1 ' +
                          (netBalance >= 0 ? 'text-emerald-400' : 'text-red-400')
                        }
                      >
                        {netBalance.toLocaleString('tr-TR')} ₺
                      </div>
                    </div>
                  </div>

                  {/* Yeni Gelir / Gider Ekleme Formu */}
                  <form
                    onSubmit={handleAddCashTransaction}
                    className="bg-white rounded-2xl p-6 border border-neutral-200 space-y-4"
                  >
                    <h3 className="font-black text-base">Yeni Kasa Kaydı Ekle</h3>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      <select name="type" required className="px-3 py-2.5 rounded-xl border text-sm font-bold">
                        <option value="expense">Gider (-)</option>
                        <option value="income">Ekstra Gelir (+)</option>
                      </select>
                      <select name="category" required className="px-3 py-2.5 rounded-xl border text-sm">
                        <option value="Halı Saha Kirası">Halı Saha Kirası</option>
                        <option value="Servis Ücreti">Servis Ücreti</option>
                        <option value="Forma / Malzeme">Forma / Malzeme</option>
                        <option value="Antrenör Ödemesi">Antrenör Ödemesi</option>
                        <option value="Sponsorluk / Bağış">Sponsorluk / Bağış</option>
                        <option value="Diğer">Diğer</option>
                      </select>
                      <input
                        name="amount"
                        type="number"
                        required
                        min="1"
                        placeholder="Tutar (TL)"
                        className="px-3 py-2.5 rounded-xl border text-sm"
                      />
                      <input
                        name="date"
                        type="date"
                        required
                        defaultValue={todayISO()}
                        className="px-3 py-2.5 rounded-xl border text-sm"
                      />
                      <input
                        name="note"
                        required
                        placeholder="Açıklama"
                        className="px-3 py-2.5 rounded-xl border text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#dc2626] hover:bg-red-700 text-white text-sm font-black"
                    >
                      Kaydet
                    </button>
                  </form>

                  {/* Kasa Hareket Listesi */}
                  <div className="bg-white rounded-2xl border overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                        <tr>
                          <th className="p-4">Tarih</th>
                          <th className="p-4">Tür</th>
                          <th className="p-4">Kategori</th>
                          <th className="p-4">Açıklama</th>
                          <th className="p-4 text-right">Tutar</th>
                          <th className="p-4 text-right">Sil</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {cashTransactions.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-6 text-center text-neutral-500 text-xs">
                              Henüz ekstra gelir veya gider kaydı eklenmemiş.
                            </td>
                          </tr>
                        ) : (
                          cashTransactions.map((tx) => (
                            <tr key={tx.id}>
                              <td className="p-4 text-xs">{formatDateTR(tx.date)}</td>
                              <td className="p-4 text-xs">
                                <span
                                  className={
                                    'px-2.5 py-1 rounded-full font-black ' +
                                    (tx.type === 'expense'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-emerald-100 text-emerald-700')
                                  }
                                >
                                  {tx.type === 'expense' ? 'Gider' : 'Ekstra Gelir'}
                                </span>
                              </td>
                              <td className="p-4 text-xs font-bold">{tx.category}</td>
                              <td className="p-4 text-xs">{tx.note}</td>
                              <td
                                className={
                                  'p-4 text-right text-xs font-black ' +
                                  (tx.type === 'expense' ? 'text-red-600' : 'text-emerald-600')
                                }
                              >
                                {tx.type === 'expense' ? '-' : '+'}
                                {Number(tx.amount).toLocaleString('tr-TR')} ₺
                              </td>
                              <td className="p-4 text-right">
                                <button
                                  onClick={() => handleDeleteCashTransaction(tx.id)}
                                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {adminTab === 'groups' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-black">Yaş Grupları</h2>
                    <button
                      onClick={() => setGroupModal({ open: true, data: null })}
                      className="px-4 py-2 rounded-xl bg-[#dc2626] text-white text-xs font-black flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" /> Grup Ekle
                    </button>
                  </div>
                  <div className="grid md:grid-cols-3 gap-4">
                    {groups.map((g) => (
                      <div key={g.id} className="bg-white rounded-2xl p-5 border space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] font-black text-[#dc2626] uppercase">
                              {g.ageRange}
                            </span>
                            <div className="font-black text-lg">{g.name}</div>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => setGroupModal({ open: true, data: g })}
                              className="p-1.5 rounded-lg hover:bg-neutral-100"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteGroup(g.id)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div className="text-xs text-neutral-600">{g.days} • {g.time}</div>
                        <div className="text-xs text-neutral-500">{g.location}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === 'students' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-lg font-black">Öğrenciler & 30 Günlük Aidat Takibi</h2>
                    <button
                      onClick={() => {
                        setStudentPhotoPreview('');
                        setStudentModal({ open: true, data: null });
                      }}
                      className="px-4 py-2 rounded-xl bg-[#dc2626] text-white text-xs font-black flex items-center gap-1 self-start sm:self-auto"
                    >
                      <Plus className="w-4 h-4" /> Öğrenci Ekle
                    </button>
                  </div>

                  {/* Aylık Beklenen Ödeme Özeti */}
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="bg-white rounded-2xl p-4 border border-neutral-200">
                      <div className="text-xs font-bold text-neutral-500">Bu Ay Beklenen Ödeme</div>
                      <div className="text-2xl font-black text-blue-600 mt-0.5">
                        {expectedMonthlyTotal.toLocaleString('tr-TR')} ₺
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-neutral-200">
                      <div className="text-xs font-bold text-neutral-500">Geciken Toplam Tutar</div>
                      <div className="text-2xl font-black text-[#dc2626] mt-0.5">
                        {overdueTotalAmount.toLocaleString('tr-TR')} ₺
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-neutral-200">
                      <div className="text-xs font-bold text-neutral-500">Gösterilen Öğrenci</div>
                      <div className="text-2xl font-black mt-0.5">{filteredStudents.length} kişi</div>
                    </div>
                  </div>

                  {/* Yaş Grubuna Göre Filtreleme / Gruplandırma */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedGroupFilter('all')}
                      className={
                        'px-3.5 py-1.5 rounded-xl text-xs font-black transition-all ' +
                        (selectedGroupFilter === 'all'
                          ? 'bg-[#0f0f10] text-white'
                          : 'bg-white border border-neutral-200 text-neutral-700 hover:border-[#dc2626]')
                      }
                    >
                      Tümü ({students.length})
                    </button>
                    {groups.map((g) => {
                      const count = students.filter((s) => s.groupId === g.id).length;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setSelectedGroupFilter(g.id)}
                          className={
                            'px-3.5 py-1.5 rounded-xl text-xs font-black transition-all ' +
                            (selectedGroupFilter === g.id
                              ? 'bg-[#dc2626] text-white'
                              : 'bg-white border border-neutral-200 text-neutral-700 hover:border-[#dc2626]')
                          }
                        >
                          {g.name} ({count})
                        </button>
                      );
                    })}
                  </div>

                  <div className="bg-white rounded-2xl border overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                        <tr>
                          <th className="p-4">Öğrenci</th>
                          <th className="p-4">Grup</th>
                          <th className="p-4">Başlangıç</th>
                          <th className="p-4">Ödenen</th>
                          <th className="p-4">Durum</th>
                          <th className="p-4 text-right">İşlem</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {filteredStudents.map((s) => {
                          const fee = getStudentFeeStatus(s);
                          const grp = groups.find((g) => g.id === s.groupId);
                          const parentWaPhone = '90' + normalizePhone(s.parentPhone);
                          const reminderText =
                            'Merhaba ' +
                            s.parentName +
                            ', ' +
                            siteSettings.academyName +
                            ' öğrencimiz ' +
                            s.name +
                            ' için ' +
                            (fee.isOverdue
                              ? Math.abs(fee.daysLeft) + ' gün gecikmiş '
                              : fee.daysLeft + ' gün kalan ') +
                            (s.monthlyFee || 2500) +
                            ' TL aidat hatırlatması yapmak isteriz. IBAN: ' +
                            bankInfo.iban +
                            ' (' +
                            bankInfo.accountHolder +
                            '). Teşekkür ederiz.';
                          return (
                            <tr key={s.id}>
                              <td className="p-4 flex items-center gap-3">
                                {s.photoUrl ? (
                                  <img src={s.photoUrl} alt={s.name} className="w-10 h-10 rounded-xl object-cover border" />
                                ) : (
                                  <div className="w-10 h-10 rounded-xl bg-[#0f0f10] text-white flex items-center justify-center font-black text-xs">
                                    {s.name.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <div className="font-bold">{s.name}</div>
                                  <div className="text-xs text-neutral-500">
                                    {s.parentName} • {s.parentPhone}
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 text-xs">{grp?.name || '-'}</td>
                              <td className="p-4 text-xs">{formatDateTR(s.startDate)}</td>
                              <td className="p-4 text-xs font-bold">{fee.paidCount} Dönem</td>
                              <td className="p-4 text-xs">
                                <span
                                  className={
                                    'px-2 py-1 rounded-full font-black ' +
                                    (fee.isOverdue
                                      ? 'bg-red-100 text-red-700'
                                      : fee.isUpcoming
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-700')
                                  }
                                >
                                  {fee.isOverdue
                                    ? Math.abs(fee.daysLeft) + ' gün gecikti'
                                    : fee.daysLeft + ' gün kaldı'}
                                </span>
                              </td>
                              <td className="p-4 text-right space-x-1 whitespace-nowrap">
                                <a
                                  href={'https://wa.me/' + parentWaPhone + '?text=' + encodeURIComponent(reminderText)}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="WhatsApp Aidat Hatırlatma Gönder"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366] hover:bg-emerald-600 text-white text-xs font-bold"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" /> WP
                                </a>
                                <button
                                  onClick={() => handleRecordPayment(s.id)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                                >
                                  Aidat Al
                                </button>
                                <button
                                  onClick={() => setHistoryModalStudent(s)}
                                  className="px-2.5 py-1.5 rounded-lg bg-neutral-100 text-xs font-bold"
                                >
                                  Geçmiş
                                </button>
                                <button
                                  onClick={() => {
                                    setStudentPhotoPreview(s.photoUrl || '');
                                    setStudentModal({ open: true, data: s });
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-neutral-100"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteStudent(s.id)}
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {adminTab === 'notifications' && (
                <div className="space-y-4">
                  <h2 className="text-lg font-black">Veli Ödeme Bildirimleri</h2>
                  {paymentNotifications.length === 0 ? (
                    <div className="bg-white p-8 rounded-2xl border text-center text-neutral-500 text-sm">
                      Henüz ödeme bildirimi yok.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {paymentNotifications.map((n) => {
                        const stu = students.find((s) => s.id === n.studentId);
                        return (
                          <div
                            key={n.id}
                            className="bg-white rounded-2xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div>
                              <div className="font-black">
                                {stu?.name || 'Bilinmeyen Öğrenci'} • {n.amount} ₺
                              </div>
                              <div className="text-xs text-neutral-500">
                                Tarih: {formatDateTR(n.date)} | Not: {n.note}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {n.status === 'pending' ? (
                                <>
                                  <button
                                    onClick={() => handleApproveNotification(n)}
                                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black"
                                  >
                                    Onayla
                                  </button>
                                  <button
                                    onClick={() => handleRejectNotification(n)}
                                    className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-black"
                                  >
                                    Reddet
                                  </button>
                                </>
                              ) : (
                                <span
                                  className={
                                    'px-3 py-1 rounded-full text-xs font-black ' +
                                    (n.status === 'approved'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-red-100 text-red-700')
                                  }
                                >
                                  {n.status === 'approved' ? 'Onaylandı' : 'Reddedildi'}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {adminTab === 'coaches' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-black">Antrenör Kadrosu</h2>
                    <button
                      onClick={() => {
                        setCoachPhotoPreview('');
                        setCoachModal({ open: true, data: null });
                      }}
                      className="px-4 py-2 rounded-xl bg-[#dc2626] text-white text-xs font-black flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" /> Antrenör Ekle
                    </button>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {coaches.map((c) => (
                      <div key={c.id} className="bg-white rounded-2xl p-5 border flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {c.photoUrl ? (
                            <img src={c.photoUrl} alt={c.name} className="w-12 h-12 rounded-xl object-cover border" />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-[#0f0f10] text-white flex items-center justify-center font-black">
                              {c.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="text-[10px] font-black uppercase text-[#dc2626]">{c.role}</div>
                            <div className="font-black">{c.name}</div>
                            <div className="text-xs text-neutral-500">{c.phone}</div>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setCoachPhotoPreview(c.photoUrl || '');
                              setCoachModal({ open: true, data: c });
                            }}
                            className="p-1.5 rounded-lg hover:bg-neutral-100"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCoach(c.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === 'sponsors' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-black">Sponsor Yönetimi</h2>
                    <button
                      onClick={() => {
                        setSponsorLogoPreview('');
                        setSponsorModal({ open: true, data: null });
                      }}
                      className="px-4 py-2 rounded-xl bg-[#dc2626] text-white text-xs font-black flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" /> Sponsor Ekle
                    </button>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {sponsors.map((sp) => (
                      <div key={sp.id} className="bg-white rounded-2xl p-5 border flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {sp.logoUrl ? (
                            <img src={sp.logoUrl} alt={sp.name} className="w-12 h-12 rounded-xl object-contain border p-1" />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-[#0f0f10] text-white flex items-center justify-center">
                              <Handshake className="w-5 h-5 text-[#dc2626]" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="text-[10px] font-black uppercase text-[#dc2626]">{sp.tier}</span>
                            <div className="font-black truncate">{sp.name}</div>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setSponsorLogoPreview(sp.logoUrl || '');
                              setSponsorModal({ open: true, data: sp });
                            }}
                            className="p-1.5 rounded-lg hover:bg-neutral-100"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteSponsor(sp.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === 'messages' && (
                <div className="space-y-4">
                  <h2 className="text-lg font-black">Gelen Mesajlar</h2>
                  <div className="space-y-3">
                    {messages.map((m) => (
                      <div key={m.id} className="bg-white rounded-2xl p-5 border space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="font-black">
                            {m.senderName} {m.senderPhone ? '• ' + m.senderPhone : ''}
                          </span>
                          <span className="text-neutral-400">{m.source} • {formatDateTR(m.date)}</span>
                        </div>
                        <p className="text-sm">{m.text}</p>
                        {m.reply ? (
                          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">
                            Yanıtınız: {m.reply}
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleReplyMessage(m.id, e.target.reply.value);
                            }}
                            className="flex gap-2"
                          >
                            <input
                              name="reply"
                              required
                              placeholder="Yanıt yazın..."
                              className="flex-1 px-3 py-2 rounded-xl border text-xs"
                            />
                            <button
                              type="submit"
                              className="px-4 py-2 rounded-xl bg-[#0f0f10] text-white text-xs font-bold"
                            >
                              Yanıtla
                            </button>
                          </form>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === 'announcements' && (
                <div className="space-y-4">
                  <form onSubmit={handleAddAnnouncement} className="bg-white rounded-2xl p-5 border space-y-3">
                    <h2 className="font-black">Yeni Duyuru Yayınla</h2>
                    <input name="title" required placeholder="Duyuru Başlığı" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <textarea name="content" required rows={2} placeholder="Duyuru içeriği..." className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <button type="submit" className="px-5 py-2 rounded-xl bg-[#dc2626] text-white text-xs font-black">
                      Yayınla
                    </button>
                  </form>
                  <div className="space-y-2">
                    {announcements.map((a) => (
                      <div key={a.id} className="bg-white rounded-2xl p-4 border flex justify-between items-start gap-3">
                        <div>
                          <div className="font-black">{a.title}</div>
                          <div className="text-xs text-neutral-600 mt-1">{a.content}</div>
                        </div>
                        <button
                          onClick={() => setAnnouncements((prev) => prev.filter((x) => x.id !== a.id))}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === 'bank' && (
                <form onSubmit={handleSaveBank} className="bg-white rounded-2xl p-6 border max-w-xl space-y-3">
                  <h2 className="text-lg font-black">Banka & IBAN Ayarları</h2>
                  <input name="bankName" defaultValue={bankInfo.bankName} required placeholder="Banka Adı" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  <input name="accountHolder" defaultValue={bankInfo.accountHolder} required placeholder="Hesap Sahibi" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  <input name="iban" defaultValue={bankInfo.iban} required placeholder="IBAN" className="w-full px-3 py-2 rounded-xl border text-sm font-mono" />
                  <textarea name="note" defaultValue={bankInfo.note} rows={2} placeholder="Açıklama Notu" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#dc2626] text-white text-sm font-black">
                    Kaydet
                  </button>
                </form>
              )}

              {adminTab === 'site' && (
                <form
                  onSubmit={handleSaveSiteSettings}
                  className="bg-white rounded-2xl p-6 border max-w-3xl space-y-5"
                >
                  <div>
                    <h2 className="text-lg font-black">Site, Logo & Ana Sayfa Ayarları</h2>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input name="academyName" defaultValue={siteSettings.academyName} required placeholder="Akademi Adı" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <input name="tagline" defaultValue={siteSettings.tagline} placeholder="Slogan" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  </div>
                  <input name="seasonBadge" defaultValue={siteSettings.seasonBadge} placeholder="Sezon Rozeti" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  <input name="missionTitle" defaultValue={mission.title} required placeholder="Ana Başlık" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  <textarea name="missionSubtitle" defaultValue={mission.subtitle} rows={2} placeholder="Alt Açıklama" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  <textarea name="missionPoints" defaultValue={mission.points.join('\n')} rows={4} placeholder="Maddeler (her satıra 1 madde)" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input name="phone1Label" defaultValue={siteSettings.phone1Label} placeholder="1. Kişi" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <input name="phone1" defaultValue={siteSettings.phone1} placeholder="1. Tel" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <input name="whatsapp1" defaultValue={siteSettings.whatsapp1} placeholder="1. WP" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input name="phone2Label" defaultValue={siteSettings.phone2Label} placeholder="2. Kişi" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <input name="phone2" defaultValue={siteSettings.phone2} placeholder="2. Tel" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <input name="whatsapp2" defaultValue={siteSettings.whatsapp2} placeholder="2. WP" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input name="address" defaultValue={siteSettings.address} placeholder="Tesis Adresi" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <input name="mapUrl" defaultValue={siteSettings.mapUrl} placeholder="Google Maps Linki" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  </div>
                  <input name="instagram" defaultValue={siteSettings.instagram} placeholder="Instagram" className="w-full px-3 py-2 rounded-xl border text-sm" />
                  <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#dc2626] hover:bg-red-700 text-white text-sm font-black">
                    Değişiklikleri Kaydet
                  </button>
                </form>
              )}

              {adminTab === 'admins' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-black">Yönetici Hesapları</h2>
                    <button
                      onClick={() => setAdminModal({ open: true, data: null })}
                      className="px-4 py-2 rounded-xl bg-[#dc2626] text-white text-xs font-black flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" /> Yönetici Ekle
                    </button>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {admins.map((a) => (
                      <div key={a.id} className="bg-white rounded-2xl p-5 border flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-[#0f0f10] text-white flex items-center justify-center">
                            <KeyRound className="w-5 h-5 text-[#dc2626]" />
                          </div>
                          <div>
                            <div className="font-black">{a.fullName}</div>
                            <div className="text-xs text-neutral-500">Kullanıcı: <b>{a.username}</b></div>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => setAdminModal({ open: true, data: a })}
                            className="p-1.5 rounded-lg hover:bg-neutral-100"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteAdmin(a.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {/* ==================== MODALLAR ==================== */}
      {groupModal.open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveGroup} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black">{groupModal.data ? 'Grubu Düzenle' : 'Yeni Grup'}</h3>
              <button type="button" onClick={() => setGroupModal({ open: false, data: null })}><X className="w-5 h-5" /></button>
            </div>
            <input name="name" required defaultValue={groupModal.data?.name || ''} placeholder="Grup Adı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="ageRange" required defaultValue={groupModal.data?.ageRange || ''} placeholder="Yaş Aralığı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="days" required defaultValue={groupModal.data?.days || 'Cumartesi - Pazar'} placeholder="Antrenman Günleri" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="time" required defaultValue={groupModal.data?.time || '11:45 - 13:00'} placeholder="Antrenman Saatleri" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="location" required defaultValue={groupModal.data?.location || 'Üniversite Yolu üzeri Metropol Halısaha'} placeholder="Tesis" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setGroupModal({ open: false, data: null })} className="px-4 py-2 rounded-xl bg-neutral-100 text-sm font-bold">İptal</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#dc2626] text-white text-sm font-bold">Kaydet</button>
            </div>
          </form>
        </div>
      )}

      {studentModal.open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveStudent} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black">{studentModal.data ? 'Öğrenciyi Düzenle' : 'Yeni Öğrenci'}</h3>
              <button type="button" onClick={() => setStudentModal({ open: false, data: null })}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-neutral-50 border">
              {studentPhotoPreview ? (
                <img src={studentPhotoPreview} alt="Önizleme" className="w-12 h-12 rounded-xl object-cover border" />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#0f0f10] text-white flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
              )}
              <label className="px-3 py-1.5 rounded-lg bg-[#0f0f10] text-white text-xs font-bold cursor-pointer">
                Fotoğraf Seç
                <input type="file" accept="image/*" onChange={(e) => handlePhotoFileChange(e, setStudentPhotoPreview)} className="hidden" />
              </label>
            </div>
            <input name="name" required defaultValue={studentModal.data?.name || ''} placeholder="Öğrenci Adı Soyadı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="birthYear" defaultValue={studentModal.data?.birthYear || ''} placeholder="Doğum Yılı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="parentName" required defaultValue={studentModal.data?.parentName || ''} placeholder="Veli Adı Soyadı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="parentPhone" required defaultValue={studentModal.data?.parentPhone || ''} placeholder="Veli Telefonu" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <select name="groupId" defaultValue={studentModal.data?.groupId || groups[0]?.id || ''} className="w-full px-3 py-2 rounded-xl border text-sm">
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name} ({g.ageRange})</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-neutral-500">Başlangıç</label>
                <input name="startDate" type="date" required defaultValue={studentModal.data?.startDate || todayISO()} className="w-full px-3 py-2 rounded-xl border text-sm" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-neutral-500">Aidat (TL)</label>
                <input name="monthlyFee" type="number" required defaultValue={studentModal.data?.monthlyFee || 2500} className="w-full px-3 py-2 rounded-xl border text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setStudentModal({ open: false, data: null })} className="px-4 py-2 rounded-xl bg-neutral-100 text-sm font-bold">İptal</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#dc2626] text-white text-sm font-bold">Kaydet</button>
            </div>
          </form>
        </div>
      )}

      {coachModal.open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveCoach} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black">{coachModal.data ? 'Antrenörü Düzenle' : 'Yeni Antrenör'}</h3>
              <button type="button" onClick={() => setCoachModal({ open: false, data: null })}><X className="w-5 h-5" /></button>
            </div>
            <input name="name" required defaultValue={coachModal.data?.name || ''} placeholder="Adı Soyadı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="role" required defaultValue={coachModal.data?.role || 'Antrenör'} placeholder="Görev" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="license" defaultValue={coachModal.data?.license || ''} placeholder="Uzmanlık / Lisans" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="phone" defaultValue={coachModal.data?.phone || ''} placeholder="Telefon" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCoachModal({ open: false, data: null })} className="px-4 py-2 rounded-xl bg-neutral-100 text-sm font-bold">İptal</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#dc2626] text-white text-sm font-bold">Kaydet</button>
            </div>
          </form>
        </div>
      )}

      {sponsorModal.open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveSponsor} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black">{sponsorModal.data ? 'Sponsoru Düzenle' : 'Yeni Sponsor'}</h3>
              <button type="button" onClick={() => setSponsorModal({ open: false, data: null })}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-neutral-50 border">
              {sponsorLogoPreview ? (
                <img src={sponsorLogoPreview} alt="Logo" className="w-12 h-12 rounded-xl object-contain border bg-white p-1" />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#0f0f10] text-white flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
              )}
              <div className="flex items-center gap-2">
                <label className="px-3 py-1.5 rounded-lg bg-[#0f0f10] text-white text-xs font-bold cursor-pointer">
                  Logo / Fotoğraf Seç
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePhotoFileChange(e, setSponsorLogoPreview)}
                    className="hidden"
                  />
                </label>
                {sponsorLogoPreview && (
                  <button
                    type="button"
                    onClick={() => setSponsorLogoPreview('')}
                    className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold"
                  >
                    Kaldır
                  </button>
                )}
              </div>
            </div>
            <input name="name" required defaultValue={sponsorModal.data?.name || ''} placeholder="Sponsor Firma Adı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="tier" required defaultValue={sponsorModal.data?.tier || 'Resmi Sponsor'} placeholder="Sponsorluk Türü" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="website" defaultValue={sponsorModal.data?.website || ''} placeholder="Web Sitesi / Instagram" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSponsorModal({ open: false, data: null })} className="px-4 py-2 rounded-xl bg-neutral-100 text-sm font-bold">İptal</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#dc2626] text-white text-sm font-bold">Kaydet</button>
            </div>
          </form>
        </div>
      )}

      {adminModal.open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveAdmin} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black">{adminModal.data ? 'Yöneticiyi Düzenle' : 'Yeni Yönetici'}</h3>
              <button type="button" onClick={() => setAdminModal({ open: false, data: null })}><X className="w-5 h-5" /></button>
            </div>
            <input name="fullName" required defaultValue={adminModal.data?.fullName || ''} placeholder="Ad Soyad" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="username" required defaultValue={adminModal.data?.username || ''} placeholder="Kullanıcı Adı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="password" type="text" required defaultValue={adminModal.data?.password || ''} placeholder="Şifre" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAdminModal({ open: false, data: null })} className="px-4 py-2 rounded-xl bg-neutral-100 text-sm font-bold">İptal</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#dc2626] text-white text-sm font-bold">Kaydet</button>
            </div>
          </form>
        </div>
      )}

      {historyModalStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black">{historyModalStudent.name} - Ödeme Geçmişi</h3>
              <button onClick={() => setHistoryModalStudent(null)}><X className="w-5 h-5" /></button>
            </div>
            {(historyModalStudent.payments || []).length === 0 ? (
              <div className="text-sm text-neutral-500">Henüz ödeme kaydı yok.</div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {historyModalStudent.payments.map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-neutral-50 border text-xs flex justify-between items-center gap-2">
                    <div>
                      <div className="font-bold">{p.note}</div>
                      <div className="text-neutral-500">{formatDateTR(p.date)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="font-black text-emerald-700">{p.amount} ₺</div>
                      <button
                        type="button"
                        onClick={() => handleDeletePayment(historyModalStudent.id, p.id)}
                        title="Bu ödemeyi sil / geri al"
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-100 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => setHistoryModalStudent(null)}
              className="w-full py-2.5 rounded-xl bg-[#0f0f10] text-white text-sm font-bold"
            >
              Kapat
            </button>
          </div>
        </div>
      )}

      {/* Yüzen (Floating) WhatsApp Butonu - Muhammed Fatih Turgut */}
      <a
        href={
          'https://wa.me/' +
          fatihWaNumber +
          '?text=' +
          encodeURIComponent(
            'Merhaba Fatih Hocam, ' +
              siteSettings.academyName +
              ' (9 Ocak 2027 Cumartesi 11:45 açılışı) hakkında bilgi almak istiyorum.'
          )
        }
        target="_blank"
        rel="noreferrer"
        title="WhatsApp'tan Fatih Hocaya Yazın"
        className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-[#25D366] hover:bg-emerald-600 text-white shadow-2xl flex items-center justify-center hover:scale-110 transition-all"
      >
        <MessageCircle className="w-7 h-7" />
      </a>
    </div>
  );
}
