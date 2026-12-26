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
  RotateCcw,
  Wallet,
  TrendingUp,
  TrendingDown,
  Shirt,
  HeartPulse,
  FileText,
  Download,
  Search,
  Image as ImageIcon
} from 'lucide-react';

// ==================== FIREBASE BAĞLANTISI ====================
const firebaseConfig = {
  apiKey: "AIzaSyA5e45ia4IF7-EUtK-29L3TytF1cE4kESE",
  authDomain: "sivas-2m-futbol.firebaseapp.com",
  projectId: "sivas-2m-futbol",
  storageBucket: "sivas-2m-futbol.firebasestorage.app",
  messagingSenderId: "750781191121",
  appId: "1:750781191121:web:92e03ec3dc438f192c06f0"
};

let db = null;
try {
  const firebaseApp = initializeApp(firebaseConfig);
  db = getFirestore(firebaseApp);
} catch (err) {
  console.warn('Firebase başlatılamadı, localStorage ile devam ediliyor:', err);
}

const CLOUD_DOC_REF = db ? doc(db, 'sivas2m', 'appData') : null;

// ==================== RAKİP FORMA BEDEN LİSTESİ ====================
const JERSEY_SET_PRICE = 1000;

const JERSEY_SIZES = [
  { code: '116', label: '116 (0-2 YAŞ)' },
  { code: '128', label: '128 (3-4 YAŞ)' },
  { code: '140', label: '140 (5-6 YAŞ)' },
  { code: '152', label: '152 (7-8 YAŞ)' },
  { code: '164', label: '164 (9-10 YAŞ)' },
  { code: '176', label: '176 (11-12 YAŞ)' },
  { code: 'XSMALL', label: 'XSMALL (13-14 YAŞ)' },
  { code: 'SMALL', label: 'SMALL (48-59 KİLO)' },
  { code: 'MEDIUM', label: 'MEDIUM (60-70 KİLO)' },
  { code: 'LARGE', label: 'LARGE (70-81 KİLO)' },
  { code: 'XLARGE', label: 'XLARGE (82-101 KİLO)' },
  { code: '2XLARGE', label: '2XLARGE (102-110 KİLO)' },
  { code: '3XLARGE', label: '3XLARGE (111-119 KİLO)' },
  { code: '4XLARGE', label: '4XLARGE (120-128 KİLO)' },
  { code: '5XLARGE', label: '5XLARGE (129-135 KİLO)' }
];

const EXPENSE_CATEGORIES = [
  'Halı Saha Kirası',
  'Servis Ücreti',
  'Forma & Malzeme',
  'Antrenör Ödemesi',
  'Diğer Gider'
];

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

const normalizePhone = (val) => (val || '').replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '');

const formatWhatsAppNumber = (phone) => {
  const digits = normalizePhone(phone);
  return digits ? `90${digits}` : '';
};

const getMessageThread = (m) => {
  if (Array.isArray(m.thread) && m.thread.length > 0) return m.thread;
  const list = [];
  if (m.text) {
    list.push({
      id: `${m.id}-0`,
      sender: 'parent',
      name: m.senderName || 'Veli',
      text: m.text,
      date: m.date || todayISO()
    });
  }
  if (m.reply) {
    list.push({
      id: `${m.id}-1`,
      sender: 'admin',
      name: 'Yönetim',
      text: m.reply,
      date: m.date || todayISO()
    });
  }
  return list;
};

const getStudentFeeStatus = (student) => {
  const start = student.startDate || todayISO();
  const paidCount = (student.payments || []).length;
  const currentDueDate = addDaysISO(start, paidCount * 30);
  const nextRenewalDate = addDaysISO(start, (paidCount + 1) * 30);
  const daysLeft = daysBetween(todayISO(), currentDueDate);
  const isOverdue = daysLeft < 0;
  return {
    paidCount,
    currentDueDate,
    nextRenewalDate,
    daysLeft,
    isOverdue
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

// Excel uyumlu CSV indirme (Türkçe karakterler için UTF-8 BOM)
const downloadCSV = (filename, headers, rows) => {
  const escapeCell = (val) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(';'), ...rows.map((r) => r.map(escapeCell).join(';'))].join(
      '\r\n'
    );
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// ==================== VARSAYILAN VERİLER ====================
const DEFAULT_MISSION = {
  title: 'Sivas’ta Geleceğin Futbolcularını Yetiştiriyoruz',
  subtitle:
    '6–13 yaş grubu çocuklarımız için güvenli, disiplinli ve modern antrenman ortamında teknik, taktik ve koordinasyon odaklı futbol eğitimi.',
  points: [
    'Yaş gruplarına özel bilimsel antrenman programı',
    'Teknik, taktik, koordinasyon ve özgüven gelişimi',
    'Üniversite Yolu üzerinde kapalı ve güvenli tesis',
    'Düzenli veli bilgilendirmesi ve şeffaf aidat takibi'
  ]
};

const DEFAULT_SITE_SETTINGS = {
  academyName: 'SİVAS 2M FUTBOL OKULU',
  tagline: 'Geleceğin Yıldızları',
  seasonBadge: 'Sezon Açılışı: 8 Ocak 2027',
  logoUrl: '',
  jerseyImageUrl: '',
  phone1: '0553 635 18 52',
  phone1Label: 'Muhammed Demir',
  phone2: '0543 788 80 31',
  phone2Label: 'Muhammed Fatih Turgut',
  whatsapp1: '905536351852',
  whatsapp2: '905437888031',
  address: 'Üniversite Yolu Kapalı Tesis, Sivas',
  instagram: '@sivas2mfutbolokulu'
};

const DEFAULT_GROUPS = [
  {
    id: 'grp-1',
    name: 'U8–U9 Minikler',
    ageRange: '6–8 Yaş',
    days: 'Cumartesi - Pazar',
    time: '11:00 - 12:00',
    location: 'Üniversite Yolu Kapalı Tesis'
  },
  {
    id: 'grp-2',
    name: 'U10–U11 Yıldızlar',
    ageRange: '9–10 Yaş',
    days: 'Cumartesi - Pazar',
    time: '12:00 - 13:00',
    location: 'Üniversite Yolu Kapalı Tesis'
  },
  {
    id: 'grp-3',
    name: 'U12–U13 Gelişim',
    ageRange: '11–13 Yaş',
    days: 'Cumartesi - Pazar',
    time: '11:00 - 13:00',
    location: 'Üniversite Yolu Kapalı Tesis'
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
    usesShuttle: false,
    shuttleFee: 0,
    shuttleAddress: '',
    healthNote: '',
    healthReportUrl: '',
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
    usesShuttle: false,
    shuttleFee: 0,
    shuttleAddress: '',
    healthNote: '',
    healthReportUrl: '',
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
    title: 'Yeni Sezon Açılışı: 8 Ocak 2027',
    content:
      'Sivas 2M Futbol Okulu yeni sezon antrenmanlarımız 8 Ocak 2027 tarihinde Üniversite Yolu üzerindeki kapalı tesisimizde başlayacaktır.',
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
    date: '2026-12-23',
    thread: [
      {
        id: 't-1',
        sender: 'parent',
        name: 'Ahmet Yılmaz',
        text: 'Hocam yeni sezon için forma bedenini ne zaman bildireceğiz?',
        date: '2026-12-23'
      },
      {
        id: 't-2',
        sender: 'admin',
        name: 'Yönetim',
        text: 'Merhaba Ahmet Bey, ilk antrenman günü tesisimizde ölçü alacağız.',
        date: '2026-12-23'
      }
    ]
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
  // Sayfa yenilendiğinde aynı ekranda ve sekmede kalması için localStorage'dan yükle
  const [view, setView] = useState(() => loadStorage('s2m_v4_view', 'home'));
  const [adminTab, setAdminTab] = useState(() => loadStorage('s2m_v4_admin_tab', 'overview'));

  useEffect(() => localStorage.setItem('s2m_v4_view', JSON.stringify(view)), [view]);
  useEffect(() => localStorage.setItem('s2m_v4_admin_tab', JSON.stringify(adminTab)), [adminTab]);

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
  const [financeRecords, setFinanceRecords] = useState(() =>
    loadStorage('s2m_v4_finance', [])
  );
  const [jerseyOrders, setJerseyOrders] = useState(() =>
    loadStorage('s2m_v4_jersey_orders', [])
  );
  const [galleryItems, setGalleryItems] = useState(() =>
    loadStorage('s2m_v4_gallery', [])
  );

  // Öğrenci Arama & Filtreleme State
  const [studentSearch, setStudentSearch] = useState('');
  const [studentFilter, setStudentFilter] = useState('all'); // 'all' | 'shuttle' | 'overdue' | 'siblings'

  // Galeri Formu State
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryPreview, setGalleryPreview] = useState('');

  // Duyuru Formu State
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');

  // Gelir / Gider Formu State
  const [finType, setFinType] = useState('expense');
  const [finCategory, setFinCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [finAmount, setFinAmount] = useState('');
  const [finDate, setFinDate] = useState(todayISO());
  const [finNote, setFinNote] = useState('');

  // Sağlık Raporu Modal
  const [healthModalStudent, setHealthModalStudent] = useState(null);

  // Yanlışlıkla silmeye karşı onay & geri al
  const [deleteConfirmStudent, setDeleteConfirmStudent] = useState(null);
  const [lastDeletedStudent, setLastDeletedStudent] = useState(null);
  const undoTimerRef = useRef(null);

  // Yönetici Oturumu
  const [currentAdmin, setCurrentAdmin] = useState(() => loadStorage('s2m_v4_session_admin', null));
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Veli Paneli Seçili Öğrenci
  const [selectedParentStudentId, setSelectedParentStudentId] = useState(
    () => (students[0] && students[0].id) || ''
  );

  // Veli Telefon Giriş Oturumu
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

  // Servis kutucuğu modal durumu
  const [modalUsesShuttle, setModalUsesShuttle] = useState(false);

  // Toast Bildirim
  const [toast, setToast] = useState('');
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Kardeş sayısı hesaplama (aynı telefon numarasına kayıtlı öğrenciler)
  const phoneCounts = students.reduce((acc, s) => {
    const key = normalizePhone(s.parentPhone);
    if (key) acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const isSiblingStudent = (student) => {
    const key = normalizePhone(student.parentPhone);
    return key ? (phoneCounts[key] || 0) >= 2 : false;
  };

  // Filtrelenmiş Öğrenciler
  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.parentName || '').toLowerCase().includes(q) ||
      (s.parentPhone || '').toLowerCase().includes(q) ||
      (s.shuttleAddress || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (studentFilter === 'shuttle') return Boolean(s.usesShuttle);
    if (studentFilter === 'overdue') return getStudentFeeStatus(s).isOverdue;
    if (studentFilter === 'siblings') return isSiblingStudent(s);
    return true;
  });

  // Excel / CSV İndirme İşlemleri
  const handleExportStudentsCSV = () => {
    const headers = [
      'Öğrenci Adı',
      'Doğum Yılı',
      'Grup',
      'Veli Adı',
      'Veli Telefon',
      'Kardeş Kaydı',
      'Servis',
      'Servis Ücreti (TL)',
      'Servis Adresi',
      'Aylık Aidat (TL)',
      'Toplam Aylık (TL)',
      'Başlangıç Tarihi',
      'Ödenen Dönem',
      'Aidat Durumu'
    ];
    const rows = filteredStudents.map((s) => {
      const fee = getStudentFeeStatus(s);
      const grp = groups.find((g) => g.id === s.groupId);
      const baseFee = Number(s.monthlyFee) || 2500;
      const shFee = s.usesShuttle ? Number(s.shuttleFee) || 0 : 0;
      return [
        s.name,
        s.birthYear || '',
        grp?.name || '',
        s.parentName,
        s.parentPhone,
        isSiblingStudent(s) ? 'Evet' : 'Hayır',
        s.usesShuttle ? 'Evet' : 'Hayır',
        shFee,
        s.shuttleAddress || '',
        baseFee,
        baseFee + shFee,
        formatDateTR(s.startDate),
        fee.paidCount,
        fee.isOverdue ? `${Math.abs(fee.daysLeft)} gün gecikti` : `${fee.daysLeft} gün kaldı`
      ];
    });
    downloadCSV(`sivas2m-ogrenciler-${todayISO()}.csv`, headers, rows);
    showToast('Öğrenci listesi (CSV/Excel) indirildi.');
  };

  const handleExportFinanceCSV = () => {
    const headers = ['Tür', 'Kategori', 'Açıklama', 'Tarih', 'Tutar (TL)'];
    const rows = financeRecords.map((r) => [
      r.type === 'income' ? 'Gelir' : 'Gider',
      r.category,
      r.note || '',
      formatDateTR(r.date),
      r.type === 'income' ? r.amount : -Math.abs(Number(r.amount) || 0)
    ]);
    downloadCSV(`sivas2m-kasa-raporu-${todayISO()}.csv`, headers, rows);
    showToast('Kasa raporu (CSV/Excel) indirildi.');
  };

  // Toplu Duyuru / WhatsApp Kopyalama
  const handleCopyAnnouncementForWP = (title, content) => {
    const text =
      `📢 *${siteSettings.academyName}*\n\n` +
      `*${title}*\n${content}\n\n` +
      `Bilgilerinize sunarız. ⚽`;
    navigator.clipboard?.writeText(text);
    showToast('WhatsApp duyuru metni kopyalandı!');
  };

  const handleCopyTemplate = (label, text) => {
    navigator.clipboard?.writeText(text);
    showToast(`"${label}" şablonu kopyalandı!`);
  };

  // WhatsApp Ödeme Hatırlatma URL'i oluşturucu
  const getWhatsAppReminderUrl = (student) => {
    const waNumber = formatWhatsAppNumber(student.parentPhone);
    if (!waNumber) return null;
    const fee = getStudentFeeStatus(student);
    const baseFee = Number(student.monthlyFee) || 2500;
    const shuttleFee = student.usesShuttle ? Number(student.shuttleFee) || 0 : 0;
    const totalFee = baseFee + shuttleFee;
    const feeDetail = student.usesShuttle
      ? `${totalFee} ₺ (Aidat: ${baseFee} ₺ + Servis: ${shuttleFee} ₺)`
      : `${totalFee} ₺`;

    const periodText = `${fee.paidCount + 1}. Dönem`;
    const dueStr = formatDateTR(fee.currentDueDate);

    const statusLine = fee.isOverdue
      ? `öğrencimiz *${student.name}* için *${periodText}* (${dueStr} tarihli) ödemesi *${Math.abs(fee.daysLeft)} gün gecikmiştir*.`
      : `öğrencimiz *${student.name}* için *${periodText}* ödemesinin son tarihi *${dueStr}* (${fee.daysLeft} gün kaldı) olarak görünmektedir.`;

    const msg =
      `Merhaba *${student.parentName || 'Sayın Velimiz'}*,\n\n` +
      `${siteSettings.academyName} ${statusLine}\n\n` +
      `💰 *Tutar:* ${feeDetail}\n` +
      `🏦 *Banka:* ${bankInfo.bankName}\n` +
      `👤 *Alıcı:* ${bankInfo.accountHolder}\n` +
      `💳 *IBAN:* ${bankInfo.iban}\n\n` +
      `Ödeme yaptıktan sonra veli panelimizden bildirim oluşturabilirsiniz. İlginiz için teşekkür ederiz. ⚽`;

    return `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
  };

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
          if (Array.isArray(data.announcements)) setAnnouncements(data.announcements);
          if (data.bankInfo) setBankInfo(data.bankInfo);
          if (data.paymentNotifications) setPaymentNotifications(data.paymentNotifications);
          if (data.sponsors) setSponsors(data.sponsors);
          if (data.messages) setMessages(data.messages);
          if (data.admins) setAdmins(data.admins);
          if (data.parentPasswords) setParentPasswords(data.parentPasswords);
          if (Array.isArray(data.financeRecords)) setFinanceRecords(data.financeRecords);
          if (Array.isArray(data.jerseyOrders)) setJerseyOrders(data.jerseyOrders);
          if (Array.isArray(data.galleryItems)) setGalleryItems(data.galleryItems);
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
        financeRecords,
        jerseyOrders,
        galleryItems,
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
    financeRecords,
    jerseyOrders,
    galleryItems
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
    () => localStorage.setItem('s2m_v4_finance', JSON.stringify(financeRecords)),
    [financeRecords]
  );
  useEffect(
    () => localStorage.setItem('s2m_v4_jersey_orders', JSON.stringify(jerseyOrders)),
    [jerseyOrders]
  );
  useEffect(
    () => localStorage.setItem('s2m_v4_gallery', JSON.stringify(galleryItems)),
    [galleryItems]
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

  // Fotoğraf Önizlemeleri
  const [studentPhotoPreview, setStudentPhotoPreview] = useState('');
  const [coachPhotoPreview, setCoachPhotoPreview] = useState('');
  const [sponsorLogoPreview, setSponsorLogoPreview] = useState('');

  // Modallar
  const [studentModal, setStudentModal] = useState({ open: false, data: null });
  const [groupModal, setGroupModal] = useState({ open: false, data: null });
  const [coachModal, setCoachModal] = useState({ open: false, data: null });
  const [sponsorModal, setSponsorModal] = useState({ open: false, data: null });
  const [adminModal, setAdminModal] = useState({ open: false, data: null });
  const [historyModalStudent, setHistoryModalStudent] = useState(null);

  // Fotoğraf Küçültme
  const handlePhotoFileChange = (e, setPreview, maxSize = 240) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const max = maxSize;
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

  // ==================== GALERİ ====================
  const handleAddGalleryItem = (e) => {
    e.preventDefault();
    if (!galleryPreview) {
      showToast('Lütfen önce bir fotoğraf seçin.');
      return;
    }
    setGalleryItems((prev) => [
      {
        id: 'gal-' + Date.now(),
        title: galleryTitle.trim() || 'Antrenman Karesi',
        imageUrl: galleryPreview,
        date: todayISO()
      },
      ...prev
    ]);
    setGalleryTitle('');
    setGalleryPreview('');
    showToast('Fotoğraf galeriye eklendi.');
  };

  const handleDeleteGalleryItem = (id) => {
    setGalleryItems((prev) => prev.filter((g) => g.id !== id));
    showToast('Fotoğraf galeriden silindi.');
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
    showToast(`Hoş geldiniz, ${found.fullName}`);
  };

  const handleAdminLogout = () => {
    setCurrentAdmin(null);
    showToast('Yönetici oturumu kapatıldı.');
  };

  const handleResetParentPassword = (parentPhone, parentName) => {
    const cleaned = normalizePhone(parentPhone);
    if (!cleaned) {
      showToast('Geçerli bir veli telefon numarası bulunamadı.');
      return;
    }
    setParentPasswords((prev) => {
      const next = { ...prev };
      delete next[cleaned];
      return next;
    });
    showToast(`${parentName || 'Veli'} için şifre sıfırlandı. Bir sonraki girişte yeni şifre oluşturabilir.`);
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
    const matches = students.filter(
      (s) => normalizePhone(s.parentPhone) === pendingParentPhone
    );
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
    const matches = students.filter(
      (s) => normalizePhone(s.parentPhone) === pendingParentPhone
    );
    setLoggedParentPhone(pendingParentPhone);
    setSelectedParentStudentId(matches[0]?.id || '');
    setParentAuthStep('phone');
    setParentPhoneInput('');
    setParentPasswordInput('');
    setParentLoginError('');
    showToast(`Hoş geldiniz, ${matches[0]?.parentName || 'Veli'}`);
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
    const usesShuttle = modalUsesShuttle;
    const shuttleFee = usesShuttle ? Number(f.shuttleFee?.value) || 0 : 0;
    const shuttleAddress = usesShuttle ? (f.shuttleAddress?.value || '').trim() : '';
    const payload = {
      name: f.name.value,
      birthYear: f.birthYear.value,
      parentName: f.parentName.value,
      parentPhone: f.parentPhone.value,
      groupId: f.groupId.value,
      startDate: f.startDate.value,
      monthlyFee: Number(f.monthlyFee.value) || 2500,
      usesShuttle,
      shuttleFee,
      shuttleAddress,
      photoUrl: studentPhotoPreview || ''
    };
    if (studentModal.data) {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentModal.data.id ? { ...s, ...payload } : s
        )
      );
      showToast('Öğrenci güncellendi.');
    } else {
      const newStu = {
        ...payload,
        id: 'stu-' + Date.now(),
        healthNote: '',
        healthReportUrl: '',
        payments: []
      };
      setStudents((prev) => [...prev, newStu]);
      showToast('Yeni öğrenci kaydedildi.');
    }
    setStudentModal({ open: false, data: null });
    setStudentPhotoPreview('');
    setModalUsesShuttle(false);
  };

  const handleSaveHealthNote = (e, studentId) => {
    e.preventDefault();
    const note = (e.target.healthNote.value || '').trim();
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, healthNote: note } : s))
    );
    showToast('Sağlık bilgisi kaydedildi.');
  };

  const confirmDeleteStudent = (student) => {
    setDeleteConfirmStudent(student);
  };

  const handleDeleteStudentConfirmed = () => {
    if (!deleteConfirmStudent) return;
    const deleted = deleteConfirmStudent;
    setStudents((prev) => prev.filter((s) => s.id !== deleted.id));
    setDeleteConfirmStudent(null);
    setLastDeletedStudent(deleted);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      setLastDeletedStudent(null);
    }, 10000);
  };

  const handleUndoDeleteStudent = () => {
    if (!lastDeletedStudent) return;
    setStudents((prev) => [lastDeletedStudent, ...prev]);
    setLastDeletedStudent(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    showToast('Öğrenci başarıyla geri yüklendi.');
  };

  const handleRecordPayment = (studentId) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        const count = (s.payments || []).length + 1;
        const baseFee = Number(s.monthlyFee) || 2500;
        const extraShuttle = s.usesShuttle ? Number(s.shuttleFee) || 0 : 0;
        const totalFee = baseFee + extraShuttle;
        return {
          ...s,
          payments: [
            ...(s.payments || []),
            {
              id: 'pay-' + Date.now(),
              date: todayISO(),
              amount: totalFee,
              note: s.usesShuttle
                ? `${count}. Dönem Aidat (${baseFee}₺) + Servis (${extraShuttle}₺)`
                : `${count}. Dönem Aidatı`
            }
          ]
        };
      })
    );
    showToast('Aidat ödemesi işlendi (30 gün yenilendi).');
  };

  // ==================== FORMA SİPARİŞ & BEDEN ====================
  const handleSaveJerseyOrder = (e, student) => {
    e.preventDefault();
    const f = e.target;
    const size = f.size.value;
    const existing = jerseyOrders.find((j) => j.studentId === student.id);
    if (existing) {
      setJerseyOrders((prev) =>
        prev.map((j) =>
          j.studentId === student.id
            ? { ...j, size, price: JERSEY_SET_PRICE, updatedAt: todayISO() }
            : j
        )
      );
      showToast('Forma beden bilginiz güncellendi.');
    } else {
      setJerseyOrders((prev) => [
        {
          id: 'jrs-' + Date.now(),
          studentId: student.id,
          studentName: student.name,
          parentName: student.parentName,
          parentPhone: student.parentPhone,
          size,
          price: JERSEY_SET_PRICE,
          status: 'pending',
          date: todayISO()
        },
        ...prev
      ]);
      showToast('Forma seti (1.000 ₺) talebiniz alındı.');
    }
  };

  const handleUpdateJerseyStatus = (orderId, status) => {
    setJerseyOrders((prev) =>
      prev.map((j) => (j.id === orderId ? { ...j, status } : j))
    );
    showToast('Forma sipariş durumu güncellendi.');
  };

  const handleDeleteJerseyOrder = (orderId) => {
    setJerseyOrders((prev) => prev.filter((j) => j.id !== orderId));
    showToast('Forma kaydı silindi.');
  };

  // ==================== GELİR & GİDER ====================
  const handleAddFinanceRecord = (e) => {
    e.preventDefault();
    const amountNum = Number(finAmount);
    if (!amountNum || amountNum <= 0) {
      showToast('Lütfen geçerli bir tutar giriniz.');
      return;
    }
    setFinanceRecords((prev) => [
      {
        id: 'fin-' + Date.now(),
        type: finType,
        category: finType === 'expense' ? finCategory : 'Ekstra Gelir',
        amount: amountNum,
        date: finDate || todayISO(),
        note: finNote.trim()
      },
      ...prev
    ]);
    setFinAmount('');
    setFinNote('');
    showToast(finType === 'expense' ? 'Gider kaydedildi.' : 'Gelir kaydedildi.');
  };

  const handleDeleteFinanceRecord = (id) => {
    setFinanceRecords((prev) => prev.filter((r) => r.id !== id));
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
    const title = annTitle.trim();
    const content = annContent.trim();
    if (!title || !content) {
      showToast('Lütfen duyuru başlığı ve içeriğini doldurun.');
      return;
    }
    setAnnouncements((prev) => [
      { id: 'ann-' + Date.now(), title, content, date: todayISO() },
      ...prev
    ]);
    setAnnTitle('');
    setAnnContent('');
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
    const textVal = f.text.value.trim();
    if (!textVal) return;

    if (source === 'Veli Paneli' && studentId) {
      const existing = messages.find((m) => m.studentId === studentId && m.source === 'Veli Paneli');
      if (existing) {
        const currentThread = getMessageThread(existing);
        const newEntry = {
          id: 't-' + Date.now(),
          sender: 'parent',
          name: f.senderName.value || existing.senderName,
          text: textVal,
          date: todayISO()
        };
        setMessages((prev) =>
          prev.map((m) =>
            m.id === existing.id
              ? { ...m, thread: [...currentThread, newEntry], date: todayISO() }
              : m
          )
        );
        f.reset();
        showToast('Mesajınız sohbete eklendi.');
        return;
      }
    }

    const newMsg = {
      id: 'msg-' + Date.now(),
      source,
      senderName: f.senderName.value,
      senderPhone: f.senderPhone?.value || '',
      studentId,
      text: textVal,
      reply: '',
      date: todayISO(),
      thread: [
        {
          id: 't-' + Date.now(),
          sender: 'parent',
          name: f.senderName.value,
          text: textVal,
          date: todayISO()
        }
      ]
    };
    setMessages((prev) => [newMsg, ...prev]);
    f.reset();
    showToast('Mesajınız yönetime iletildi.');
  };

  const handleAppendReply = (messageId, senderType, senderName, text) => {
    const clean = (text || '').trim();
    if (!clean) return;
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;
        const currentThread = getMessageThread(m);
        const newEntry = {
          id: 't-' + Date.now(),
          sender: senderType,
          name: senderName,
          text: clean,
          date: todayISO()
        };
        return {
          ...m,
          reply: senderType === 'admin' ? clean : m.reply,
          date: todayISO(),
          thread: [...currentThread, newEntry]
        };
      })
    );
    showToast(senderType === 'admin' ? 'Yanıt gönderildi.' : 'Mesajınız gönderildi.');
  };

  const handleDeleteMessage = (messageId) => {
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
    showToast('Mesaj silindi.');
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
              amount: notif.amount,
              note: notif.note || `${count}. Dönem Aidatı (Bildirim)`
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

  const handleDeleteNotification = (notifId) => {
    setPaymentNotifications((prev) => prev.filter((n) => n.id !== notifId));
    showToast('Ödeme bildirimi silindi.');
  };

  const copyIban = () => {
    navigator.clipboard?.writeText(bankInfo.iban);
    showToast('IBAN panoya kopyalandı.');
  };

  // Özet İstatistikler
  const overdueStudents = students.filter((s) => getStudentFeeStatus(s).isOverdue);
  const pendingNotifications = paymentNotifications.filter((n) => n.status === 'pending');
  const totalCollected = students.reduce(
    (sum, s) => sum + (s.payments || []).reduce((pSum, p) => pSum + (Number(p.amount) || 0), 0),
    0
  );
  const totalExtraIncome = financeRecords
    .filter((r) => r.type === 'income')
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const totalExpenses = financeRecords
    .filter((r) => r.type === 'expense')
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const totalJerseyPaid = jerseyOrders
    .filter((j) => j.status === 'paid' || j.status === 'delivered')
    .reduce((sum, j) => sum + (Number(j.price) || JERSEY_SET_PRICE), 0);
  const totalIncomeAll = totalCollected + totalExtraIncome + totalJerseyPaid;
  const netBalance = totalIncomeAll - totalExpenses;

  const jerseySizeSummary = jerseyOrders.reduce((acc, j) => {
    acc[j.size] = (acc[j.size] || 0) + 1;
    return acc;
  }, {});

  const selectedStudent =
    parentStudents.find((s) => s.id === selectedParentStudentId) || parentStudents[0] || null;

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#0f0f10] font-sans flex flex-col">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0f0f10] text-white px-5 py-3 rounded-2xl shadow-xl border border-[#dc2626] flex items-center gap-2 text-sm font-bold">
          <CheckCircle className="w-4 h-4 text-[#dc2626]" />
          {toast}
        </div>
      )}

      {/* Öğrenci Silindi - Geri Al */}
      {lastDeletedStudent && (
        <div className="fixed bottom-5 left-5 right-5 sm:right-auto z-50 bg-[#0f0f10] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-amber-500 flex items-center justify-between gap-4 text-sm font-bold">
          <span>
            <b>{lastDeletedStudent.name}</b> silindi.
          </span>
          <button
            onClick={handleUndoDeleteStudent}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0f0f10] text-xs font-black flex items-center gap-1.5 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Geri Al
          </button>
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
              onClick={() => setView('home')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                view === 'home'
                  ? 'bg-[#dc2626] text-white'
                  : 'text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Ana Sayfa</span>
            </button>
            <button
              onClick={() => setView('parent')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                view === 'parent'
                  ? 'bg-[#dc2626] text-white'
                  : 'text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Veli Paneli</span>
            </button>
            <button
              onClick={() => setView('admin')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                view === 'admin'
                  ? 'bg-[#dc2626] text-white'
                  : 'text-neutral-300 hover:bg-neutral-800'
              }`}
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
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#dc2626]/20 border border-[#dc2626]/40 text-[#dc2626] text-xs font-black uppercase tracking-wider">
                  <Calendar className="w-3.5 h-3.5" /> {siteSettings.seasonBadge}
                </span>
                <h1 className="text-4xl sm:text-5xl font-black leading-tight tracking-tight">
                  {mission.title}
                </h1>
                <p className="text-neutral-300 text-base sm:text-lg leading-relaxed">
                  {mission.subtitle}
                </p>
                <div className="flex flex-wrap gap-3">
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
              <div className="bg-neutral-900/80 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-3">
                  <Trophy className="w-8 h-8 text-[#dc2626]" />
                  <div>
                    <div className="text-xs text-neutral-400 font-bold uppercase">Eğitim Odaklı</div>
                    <div className="text-xl font-black">6–13 Yaş Futbol Okulu</div>
                  </div>
                </div>
                <ul className="space-y-3">
                  {mission.points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-neutral-200">
                      <CheckCircle className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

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

          {/* Duyurular */}
          {announcements.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 pb-16">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <span className="text-[#dc2626] text-xs font-black uppercase tracking-widest">
                  Güncel Haberler
                </span>
                <h2 className="text-3xl sm:text-4xl font-black mt-1">Duyurular</h2>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="bg-white rounded-3xl p-6 border border-neutral-200 shadow-sm space-y-2 hover:border-[#dc2626] transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1.5 font-black text-[#dc2626]">
                        <Bell className="w-3.5 h-3.5" /> Duyuru
                      </span>
                      <span>{formatDateTR(a.date)}</span>
                    </div>
                    <h3 className="font-black text-lg">{a.title}</h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">{a.content}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Antrenman Fotoğraf Galerisi */}
          {galleryItems.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 pb-16">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <span className="text-[#dc2626] text-xs font-black uppercase tracking-widest">
                  Sahadan Kareler
                </span>
                <h2 className="text-3xl sm:text-4xl font-black mt-1">Antrenman Galerimiz</h2>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {galleryItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl overflow-hidden border border-neutral-200 shadow-sm group"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="p-3">
                      <div className="font-bold text-xs truncate">{item.title}</div>
                      <div className="text-[10px] text-neutral-400">{formatDateTR(item.date)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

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
                      className="bg-[#f8f8f9] rounded-2xl p-5 border border-neutral-200 flex flex-col items-center text-center gap-3 hover:border-[#dc2626] transition-all"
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
                          href={sp.website.startsWith('http') ? sp.website : `https://${sp.website}`}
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
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-neutral-900">
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-[#dc2626] shrink-0" />
                      <span>
                        {siteSettings.phone1} ({siteSettings.phone1Label})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`tel:${siteSettings.phone1.replace(/\s+/g, '')}`}
                        className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold"
                      >
                        Ara
                      </a>
                      <a
                        href={`https://wa.me/${siteSettings.whatsapp1 || '90' + normalizePhone(siteSettings.phone1)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-neutral-900">
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-[#dc2626] shrink-0" />
                      <span>
                        {siteSettings.phone2} ({siteSettings.phone2Label})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`tel:${siteSettings.phone2.replace(/\s+/g, '')}`}
                        className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold"
                      >
                        Ara
                      </a>
                      <a
                        href={`https://wa.me/${siteSettings.whatsapp2 || '90' + normalizePhone(siteSettings.phone2)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-900">
                    <MapPin className="w-5 h-5 text-[#dc2626] shrink-0" />
                    <span>{siteSettings.address}</span>
                  </div>
                  <a
                    href={`https://instagram.com/${siteSettings.instagram.replace('@', '')}`}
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
                      ? `Sponsor: ${sponsors.map((s) => s.name).join(', ')}`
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
                </div>
              </div>

              {/* Duyurular */}
              {announcements.length > 0 && (
                <div className="bg-white rounded-3xl p-5 border border-neutral-200 space-y-3">
                  <h2 className="font-black text-base flex items-center gap-2">
                    <Bell className="w-5 h-5 text-[#dc2626]" /> Güncel Duyurular
                  </h2>
                  <div className="space-y-2">
                    {announcements.map((a) => (
                      <div key={a.id} className="p-3 rounded-xl bg-red-50/60 border border-red-100">
                        <div className="flex justify-between items-center text-xs gap-2">
                          <span className="font-black text-[#0f0f10]">{a.title}</span>
                          <span className="text-neutral-500 shrink-0">{formatDateTR(a.date)}</span>
                        </div>
                        <p className="text-xs text-neutral-700 mt-1">{a.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!selectedStudent ? (
                <div className="bg-white rounded-2xl p-8 text-center text-neutral-500">
                  Henüz kayıtlı öğrenci bulunmuyor.
                </div>
              ) : (() => {
                const fee = getStudentFeeStatus(selectedStudent);
                const grp = groups.find((g) => g.id === selectedStudent.groupId);
                const stuNotifs = paymentNotifications.filter(
                  (n) => n.studentId === selectedStudent.id
                );
                const stuMessages = messages.filter(
                  (m) => m.studentId === selectedStudent.id
                );
                const stuJersey = jerseyOrders.find((j) => j.studentId === selectedStudent.id);

                return (
                  <div className="space-y-6">
                    {/* Öğrenci Kartı */}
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
                          <div className="text-xl font-black flex items-center gap-2 flex-wrap">
                            <span>{selectedStudent.name}</span>
                            {isSiblingStudent(selectedStudent) && (
                              <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black">
                                Kardeş Kaydı
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-neutral-500">
                            Veli: <b>{selectedStudent.parentName}</b> • {selectedStudent.parentPhone}
                          </div>
                          {selectedStudent.birthYear && (
                            <div className="text-[11px] text-neutral-400 mt-0.5">
                              Doğum Yılı: <b>{selectedStudent.birthYear}</b>
                            </div>
                          )}
                          {selectedStudent.usesShuttle && (
                            <div className="mt-1 space-y-0.5">
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black">
                                Servis Kullanıyor (+{Number(selectedStudent.shuttleFee) || 0} ₺)
                              </div>
                              {selectedStudent.shuttleAddress && (
                                <div className="text-[11px] text-blue-800 flex items-start gap-1">
                                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-600" />
                                  <span>{selectedStudent.shuttleAddress}</span>
                                </div>
                              )}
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
                          className={`px-3 py-1.5 rounded-full text-xs font-black ${
                            fee.isOverdue
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {fee.isOverdue ? 'Aidat Gecikti' : 'Aidat Güncel'}
                        </span>
                      </div>
                    </div>

                    {/* Sağlık Bilgisi & Raporu */}
                    <div className="bg-white rounded-3xl p-6 border border-neutral-200 space-y-4">
                      <div>
                        <h2 className="font-black text-lg flex items-center gap-2">
                          <HeartPulse className="w-5 h-5 text-[#dc2626]" /> Sağlık Bilgisi & Raporu
                        </h2>
                        <p className="text-xs text-neutral-500">
                          Öğrencimizin alerji, astım, kronik rahatsızlık veya bilmemiz gereken bir sağlık durumu varsa yazabilir ve sağlık raporu fotoğrafını yükleyebilirsiniz.
                        </p>
                      </div>

                      <form
                        key={selectedStudent.id}
                        onSubmit={(e) => handleSaveHealthNote(e, selectedStudent.id)}
                        className="space-y-3"
                      >
                        <textarea
                          name="healthNote"
                          rows={2}
                          defaultValue={selectedStudent.healthNote || ''}
                          placeholder="Örn: Toza karşı alerjisi var, astım ilacı kullanıyor, herhangi bir sorunu yok..."
                          className="w-full px-3 py-2.5 rounded-xl border text-sm"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                              <FileText className="w-4 h-4 text-[#dc2626]" />
                              {selectedStudent.healthReportUrl ? 'Raporu Değiştir' : 'Sağlık Raporu Yükle'}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handlePhotoFileChange(
                                    e,
                                    (url) => {
                                      setStudents((prev) =>
                                        prev.map((s) =>
                                          s.id === selectedStudent.id
                                            ? { ...s, healthReportUrl: url }
                                            : s
                                        )
                                      );
                                      showToast('Sağlık raporu yüklendi.');
                                    },
                                    650
                                  )
                                }
                                className="hidden"
                              />
                            </label>
                            {selectedStudent.healthReportUrl && (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-black">
                                Rapor Yüklü ✓
                              </span>
                            )}
                          </div>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-[#0f0f10] hover:bg-[#dc2626] text-white text-xs font-black transition-colors"
                          >
                            Sağlık Notunu Kaydet
                          </button>
                        </div>
                      </form>

                      {selectedStudent.healthReportUrl && (
                        <div className="pt-2 border-t flex items-center gap-3">
                          <img
                            src={selectedStudent.healthReportUrl}
                            alt="Sağlık Raporu"
                            className="w-20 h-20 rounded-xl object-cover border cursor-pointer"
                            onClick={() => setHealthModalStudent(selectedStudent)}
                          />
                          <div className="text-xs space-y-1">
                            <div className="font-bold">Yüklenen Sağlık Raporu</div>
                            <button
                              type="button"
                              onClick={() => setHealthModalStudent(selectedStudent)}
                              className="text-[#dc2626] font-bold hover:underline"
                            >
                              Büyük Görüntüle
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Forma / Şort / Çorap Sipariş & Beden Seçimi */}
                    <div className="bg-white rounded-3xl p-6 border border-neutral-200 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h2 className="font-black text-lg flex items-center gap-2">
                            <Shirt className="w-5 h-5 text-[#dc2626]" /> Forma + Şort + Çorap Seti
                          </h2>
                          <p className="text-xs text-neutral-500">
                            Formalar <b>numarasız ve isimsiz</b> teslim edilmektedir. Dileyen kendisi yazdırabilir.
                          </p>
                        </div>
                        <span className="px-4 py-1.5 rounded-full bg-red-50 text-[#dc2626] font-black text-sm self-start sm:self-auto">
                          1.000 ₺
                        </span>
                      </div>

                      {siteSettings.jerseyImageUrl && (
                        <div className="flex justify-center bg-neutral-50 rounded-2xl p-4 border border-neutral-200">
                          <img
                            src={siteSettings.jerseyImageUrl}
                            alt="Sivas 2M Futbol Okulu Forma Seti"
                            className="max-h-72 object-contain rounded-xl"
                          />
                        </div>
                      )}

                      <form
                        onSubmit={(e) => handleSaveJerseyOrder(e, selectedStudent)}
                        className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
                      >
                        <div className="flex-1">
                          <label className="text-[11px] font-bold text-neutral-500">
                            Beden Seçiniz (Rakip Forma Beden Listesi)
                          </label>
                          <select
                            name="size"
                            required
                            defaultValue={stuJersey?.size || '152'}
                            className="w-full px-3 py-2.5 rounded-xl border text-sm mt-1 bg-white"
                          >
                            {JERSEY_SIZES.map((sz) => (
                              <option key={sz.code} value={sz.code}>
                                {sz.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="submit"
                          className="px-6 py-2.5 rounded-xl bg-[#0f0f10] hover:bg-[#dc2626] text-white text-xs font-black transition-colors whitespace-nowrap"
                        >
                          {stuJersey ? 'Beden / Siparişi Güncelle' : 'Forma Seti Talep Et (1.000 ₺)'}
                        </button>
                      </form>

                      {stuJersey ? (
                        <div className="text-xs flex items-center gap-2 pt-1">
                          <span
                            className={`px-2.5 py-1 rounded-full font-black ${
                              stuJersey.status === 'delivered'
                                ? 'bg-emerald-100 text-emerald-700'
                                : stuJersey.status === 'paid'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {stuJersey.status === 'delivered'
                              ? 'Teslim Edildi'
                              : stuJersey.status === 'paid'
                              ? 'Ödendi (Hazırlanıyor)'
                              : 'Talep Alındı (Ödeme Bekliyor)'}
                          </span>
                          <span className="text-neutral-500">
                            Seçili Beden: <b>{stuJersey.size}</b>
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-neutral-400 block">
                          İsteğe bağlıdır. Kaydettikten sonra ödemeyi IBAN üzerinden yapabilirsiniz.
                        </span>
                      )}
                    </div>

                    {/* Grup & IBAN */}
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

                    {/* Ödeme Bildirimi & Yönetime Sohbet */}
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
                              defaultValue={
                                (Number(selectedStudent.monthlyFee) || 2500) +
                                (selectedStudent.usesShuttle ? Number(selectedStudent.shuttleFee) || 0 : 0)
                              }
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
                            <div className="text-xs font-bold text-neutral-500">Bildirim Geçmişi</div>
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
                                  className={`px-2 py-0.5 rounded-full font-black shrink-0 ${
                                    n.status === 'approved'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : n.status === 'rejected'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-amber-100 text-amber-700'
                                  }`}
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

                      {/* Yönetime Sohbet */}
                      <div className="bg-white rounded-3xl p-6 border border-neutral-200 space-y-4">
                        <h2 className="font-black text-lg flex items-center gap-2">
                          <MessageSquare className="w-5 h-5 text-[#dc2626]" /> Yönetimle Sohbet
                        </h2>
                        {stuMessages.length === 0 ? (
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
                        ) : (
                          <div className="space-y-4">
                            {stuMessages.map((m) => {
                              const thread = getMessageThread(m);
                              return (
                                <div key={m.id} className="space-y-3">
                                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                                    {thread.map((t) => (
                                      <div
                                        key={t.id}
                                        className={`p-3 rounded-2xl text-xs max-w-[85%] ${
                                          t.sender === 'admin'
                                            ? 'bg-[#0f0f10] text-white mr-auto'
                                            : 'bg-red-50 text-[#0f0f10] border border-red-100 ml-auto'
                                        }`}
                                      >
                                        <div className="font-black text-[10px] opacity-75 mb-0.5">
                                          {t.sender === 'admin' ? 'Yönetim' : t.name} • {formatDateTR(t.date)}
                                        </div>
                                        <div>{t.text}</div>
                                      </div>
                                    ))}
                                  </div>
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      handleAppendReply(
                                        m.id,
                                        'parent',
                                        selectedStudent.parentName,
                                        e.target.reply.value
                                      );
                                      e.target.reset();
                                    }}
                                    className="flex gap-2"
                                  >
                                    <input
                                      name="reply"
                                      required
                                      placeholder="Cevap yazın..."
                                      className="flex-1 px-3 py-2 rounded-xl border text-xs"
                                    />
                                    <button
                                      type="submit"
                                      className="px-4 py-2 rounded-xl bg-[#dc2626] hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1"
                                    >
                                      <Send className="w-3.5 h-3.5" /> Gönder
                                    </button>
                                  </form>
                                </div>
                              );
                            })}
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
                <p className="text-xs text-neutral-500">
                  Bütçe ve tüm yönetim araçları yalnızca yöneticilere açıktır.
                </p>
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
              {/* Üst Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f0f10] text-white p-5 rounded-3xl">
                <div>
                  <span className="text-[#dc2626] text-xs font-black uppercase">
                    Yönetim Paneli (Gizli)
                  </span>
                  <h1 className="text-xl font-black">Hoş geldiniz, {currentAdmin.fullName}</h1>
                </div>
                <button
                  onClick={handleAdminLogout}
                  className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-[#dc2626] text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <LogOut className="w-4 h-4" /> Çıkış Yap
                </button>
              </div>

              {/* Sekmeler */}
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'overview', label: 'Özet' },
                  { id: 'groups', label: 'Gruplar' },
                  { id: 'students', label: 'Öğrenciler & Aidat' },
                  { id: 'jerseys', label: `Forma & Bedenler (${jerseyOrders.length})` },
                  { id: 'finance', label: 'Gelir & Gider (Kasa)' },
                  { id: 'gallery', label: `Galeri (${galleryItems.length})` },
                  {
                    id: 'notifications',
                    label: `Ödeme Bildirimleri (${pendingNotifications.length})`
                  },
                  { id: 'coaches', label: 'Antrenörler' },
                  { id: 'sponsors', label: 'Sponsorlar' },
                  { id: 'messages', label: `Mesajlar (${messages.length})` },
                  { id: 'announcements', label: `Duyurular (${announcements.length})` },
                  { id: 'bank', label: 'Banka Bilgileri' },
                  { id: 'site', label: 'Site & Ana Sayfa' },
                  { id: 'admins', label: 'Yöneticiler' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setAdminTab(t.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                      adminTab === t.id
                        ? 'bg-[#dc2626] text-white shadow'
                        : 'bg-white border border-neutral-200 text-neutral-700 hover:border-[#dc2626]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* ÖZET */}
              {adminTab === 'overview' && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                    <div className="text-xs font-bold text-neutral-500">Toplam Öğrenci</div>
                    <div className="text-3xl font-black mt-1">{students.length}</div>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                    <div className="text-xs font-bold text-neutral-500">Toplam Tahsilat (Aidat + Forma)</div>
                    <div className="text-3xl font-black text-emerald-600 mt-1">
                      {totalIncomeAll.toLocaleString('tr-TR')} ₺
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                    <div className="text-xs font-bold text-neutral-500">Net Kasa</div>
                    <div className={`text-3xl font-black mt-1 ${netBalance >= 0 ? 'text-emerald-600' : 'text-[#dc2626]'}`}>
                      {netBalance.toLocaleString('tr-TR')} ₺
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-neutral-200">
                    <div className="text-xs font-bold text-neutral-500">Geciken Aidat</div>
                    <div className="text-3xl font-black text-[#dc2626] mt-1">
                      {overdueStudents.length}
                    </div>
                  </div>
                </div>
              )}

              {/* GALERİ YÖNETİMİ */}
              {adminTab === 'gallery' && (
                <div className="space-y-4">
                  <form onSubmit={handleAddGalleryItem} className="bg-white rounded-2xl p-5 border space-y-3">
                    <h2 className="font-black text-lg flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-[#dc2626]" /> Antrenman Fotoğrafı Ekle
                    </h2>
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                      <input
                        value={galleryTitle}
                        onChange={(e) => setGalleryTitle(e.target.value)}
                        placeholder="Başlık (Örn: Cumartesi Antrenmanı, Turnuva...)"
                        className="flex-1 px-3 py-2 rounded-xl border text-sm"
                      />
                      <label className="px-4 py-2 rounded-xl bg-[#0f0f10] text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5">
                        <Camera className="w-4 h-4" />
                        {galleryPreview ? 'Fotoğraf Değiştir' : 'Fotoğraf Seç'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoFileChange(e, setGalleryPreview, 640)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-[#dc2626] hover:bg-red-700 text-white text-xs font-black"
                      >
                        Galeriye Ekle
                      </button>
                    </div>
                    {galleryPreview && (
                      <div className="pt-2">
                        <img
                          src={galleryPreview}
                          alt="Önizleme"
                          className="h-32 rounded-xl object-cover border"
                        />
                      </div>
                    )}
                  </form>

                  {galleryItems.length === 0 ? (
                    <div className="bg-white p-8 rounded-2xl border text-center text-neutral-500 text-sm">
                      Henüz galeriye fotoğraf eklenmemiş. Eklediğiniz fotoğraflar Ana Sayfa'da görünür.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      {galleryItems.map((item) => (
                        <div key={item.id} className="bg-white rounded-2xl overflow-hidden border">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-40 object-cover"
                          />
                          <div className="p-3 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-xs truncate">{item.title}</div>
                              <div className="text-[10px] text-neutral-400">{formatDateTR(item.date)}</div>
                            </div>
                            <button
                              onClick={() => handleDeleteGalleryItem(item.id)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* FORMA & BEDENLER */}
              {adminTab === 'jerseys' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-black">Forma + Şort + Çorap Siparişleri (1.000 ₺)</h2>
                      <p className="text-xs text-neutral-500">
                        Formalar numarasız ve isimsizdir. Velilerin seçtiği bedenleri aşağıda görebilirsiniz.
                      </p>
                    </div>
                    <div className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-black">
                      Ödenen Forma Geliri: {totalJerseyPaid.toLocaleString('tr-TR')} ₺
                    </div>
                  </div>

                  {/* Forma Görseli Yükleme */}
                  <div className="bg-white rounded-2xl p-5 border flex flex-col sm:flex-row sm:items-center gap-4">
                    {siteSettings.jerseyImageUrl ? (
                      <img
                        src={siteSettings.jerseyImageUrl}
                        alt="Forma Görseli"
                        className="w-24 h-24 rounded-xl object-contain bg-neutral-50 border p-1 shrink-0"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-xl bg-neutral-100 text-neutral-400 flex items-center justify-center border shrink-0">
                        <Shirt className="w-8 h-8" />
                      </div>
                    )}
                    <div className="space-y-2 flex-1">
                      <div className="font-black text-sm">Forma Seti Görseli (Veli Panelinde Görünür)</div>
                      <p className="text-xs text-neutral-500">
                        Forma fotoğrafını yüklediğinizde veliler kendi panelinde beden seçerken görebilir.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <label className="px-4 py-2 rounded-xl bg-[#0f0f10] hover:bg-[#dc2626] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                          <Camera className="w-4 h-4" />
                          {siteSettings.jerseyImageUrl ? 'Forma Resmini Değiştir' : 'Forma Resmi Yükle'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handlePhotoFileChange(
                                e,
                                (url) => {
                                  setSiteSettings((prev) => ({ ...prev, jerseyImageUrl: url }));
                                  showToast('Forma görseli yüklendi.');
                                },
                                650
                              )
                            }
                            className="hidden"
                          />
                        </label>
                        {siteSettings.jerseyImageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setSiteSettings((prev) => ({ ...prev, jerseyImageUrl: '' }));
                              showToast('Forma görseli kaldırıldı.');
                            }}
                            className="px-3 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-bold"
                          >
                            Resmi Kaldır
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {Object.keys(jerseySizeSummary).length > 0 && (
                    <div className="bg-white rounded-2xl p-4 border space-y-2">
                      <div className="text-xs font-black text-neutral-500 uppercase">Beden Bazlı Sipariş Özeti</div>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(jerseySizeSummary).map(([sz, count]) => (
                          <span
                            key={sz}
                            className="px-3 py-1 rounded-full bg-[#0f0f10] text-white text-xs font-black"
                          >
                            {sz}: {count} Adet
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {jerseyOrders.length === 0 ? (
                    <div className="bg-white p-8 rounded-2xl border text-center text-neutral-500 text-sm">
                      Henüz velilerden forma siparişi/beden girişi gelmedi.
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                          <tr>
                            <th className="p-4">Öğrenci / Veli</th>
                            <th className="p-4">Beden</th>
                            <th className="p-4">Tutar</th>
                            <th className="p-4">Durum</th>
                            <th className="p-4 text-right">İşlem</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {jerseyOrders.map((j) => (
                            <tr key={j.id}>
                              <td className="p-4">
                                <div className="font-bold">{j.studentName}</div>
                                <div className="text-xs text-neutral-500">
                                  {j.parentName} • {j.parentPhone}
                                </div>
                              </td>
                              <td className="p-4 font-black text-[#dc2626]">{j.size}</td>
                              <td className="p-4 font-bold">{(Number(j.price) || JERSEY_SET_PRICE).toLocaleString('tr-TR')} ₺</td>
                              <td className="p-4">
                                <select
                                  value={j.status}
                                  onChange={(e) => handleUpdateJerseyStatus(j.id, e.target.value)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-black border ${
                                    j.status === 'delivered'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : j.status === 'paid'
                                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                  }`}
                                >
                                  <option value="pending">Ödeme Bekliyor</option>
                                  <option value="paid">Ödendi</option>
                                  <option value="delivered">Teslim Edildi</option>
                                </select>
                              </td>
                              <td className="p-4 text-right">
                                <button
                                  onClick={() => handleDeleteJerseyOrder(j.id)}
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* GELİR & GİDER (KASA) */}
              {adminTab === 'finance' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <h2 className="text-lg font-black">Kasa & Bütçe Yönetimi</h2>
                    <button
                      onClick={handleExportFinanceCSV}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4" /> Kasa Raporu (CSV) İndir
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="bg-white rounded-2xl p-5 border border-emerald-200">
                      <div className="text-xs font-bold text-neutral-500 flex items-center gap-1">
                        <TrendingUp className="w-4 h-4 text-emerald-600" /> Toplam Gelir
                      </div>
                      <div className="text-2xl font-black text-emerald-600 mt-1">
                        {totalIncomeAll.toLocaleString('tr-TR')} ₺
                      </div>
                      <div className="text-[11px] text-neutral-400 mt-1">
                        Aidat/Servis: {totalCollected.toLocaleString('tr-TR')} ₺ • Forma: {totalJerseyPaid.toLocaleString('tr-TR')} ₺ • Ekstra: {totalExtraIncome.toLocaleString('tr-TR')} ₺
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl p-5 border border-red-200">
                      <div className="text-xs font-bold text-neutral-500 flex items-center gap-1">
                        <TrendingDown className="w-4 h-4 text-[#dc2626]" /> Toplam Gider
                      </div>
                      <div className="text-2xl font-black text-[#dc2626] mt-1">
                        {totalExpenses.toLocaleString('tr-TR')} ₺
                      </div>
                    </div>
                    <div className="bg-[#0f0f10] text-white rounded-2xl p-5">
                      <div className="text-xs font-bold text-neutral-400 flex items-center gap-1">
                        <Wallet className="w-4 h-4 text-[#dc2626]" /> Net Kasa / Bakiye
                      </div>
                      <div className="text-2xl font-black mt-1">
                        {netBalance.toLocaleString('tr-TR')} ₺
                      </div>
                    </div>
                  </div>

                  <form
                    onSubmit={handleAddFinanceRecord}
                    className="bg-white rounded-2xl p-5 border space-y-3"
                  >
                    <h2 className="font-black">Gelir / Gider Kaydı Ekle</h2>
                    <div className="grid sm:grid-cols-5 gap-3">
                      <select
                        value={finType}
                        onChange={(e) => setFinType(e.target.value)}
                        className="px-3 py-2 rounded-xl border text-sm bg-white"
                      >
                        <option value="expense">Gider (-)</option>
                        <option value="income">Ekstra Gelir (+)</option>
                      </select>
                      {finType === 'expense' ? (
                        <select
                          value={finCategory}
                          onChange={(e) => setFinCategory(e.target.value)}
                          className="px-3 py-2 rounded-xl border text-sm bg-white"
                        >
                          {EXPENSE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          disabled
                          value="Ekstra Gelir"
                          className="px-3 py-2 rounded-xl border text-sm bg-neutral-50 text-neutral-500"
                        />
                      )}
                      <input
                        type="number"
                        required
                        value={finAmount}
                        onChange={(e) => setFinAmount(e.target.value)}
                        placeholder="Tutar (TL)"
                        className="px-3 py-2 rounded-xl border text-sm"
                      />
                      <input
                        type="date"
                        required
                        value={finDate}
                        onChange={(e) => setFinDate(e.target.value)}
                        className="px-3 py-2 rounded-xl border text-sm"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#dc2626] hover:bg-red-700 text-white text-xs font-black"
                      >
                        + Kaydet
                      </button>
                    </div>
                    <input
                      value={finNote}
                      onChange={(e) => setFinNote(e.target.value)}
                      placeholder="Açıklama (Örn: Aralık ayı halı saha kirası, servis ödemesi...)"
                      className="w-full px-3 py-2 rounded-xl border text-sm"
                    />
                  </form>

                  {financeRecords.length === 0 ? (
                    <div className="bg-white p-8 rounded-2xl border text-center text-neutral-500 text-sm">
                      Henüz ekstra gelir/gider kaydı eklenmemiş.
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                          <tr>
                            <th className="p-4">Tür</th>
                            <th className="p-4">Kategori</th>
                            <th className="p-4">Açıklama</th>
                            <th className="p-4">Tarih</th>
                            <th className="p-4">Tutar</th>
                            <th className="p-4 text-right">Sil</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {financeRecords.map((r) => (
                            <tr key={r.id}>
                              <td className="p-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-xs font-black ${
                                    r.type === 'income'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-red-100 text-red-700'
                                  }`}
                                >
                                  {r.type === 'income' ? 'Gelir' : 'Gider'}
                                </span>
                              </td>
                              <td className="p-4 text-xs font-bold">{r.category}</td>
                              <td className="p-4 text-xs text-neutral-600">{r.note || '-'}</td>
                              <td className="p-4 text-xs">{formatDateTR(r.date)}</td>
                              <td className={`p-4 font-black ${r.type === 'income' ? 'text-emerald-600' : 'text-[#dc2626]'}`}>
                                {r.type === 'income' ? '+' : '-'}{Number(r.amount).toLocaleString('tr-TR')} ₺
                              </td>
                              <td className="p-4 text-right">
                                <button
                                  onClick={() => handleDeleteFinanceRecord(r.id)}
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* GRUPLAR */}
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
                        <div className="text-xs text-neutral-600">
                          {g.days} • {g.time}
                        </div>
                        <div className="text-xs text-neutral-500">{g.location}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ÖĞRENCİLER & AİDAT (ARAMA, FİLTRELEME, EXCEL CSV, KARDEŞ ROZETİ) */}
              {adminTab === 'students' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-lg font-black">Öğrenciler & 30 Günlük Aidat Takibi</h2>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={handleExportStudentsCSV}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5"
                      >
                        <Download className="w-4 h-4" /> Excel (CSV) İndir
                      </button>
                      <button
                        onClick={() => {
                          setStudentPhotoPreview('');
                          setModalUsesShuttle(false);
                          setStudentModal({ open: true, data: null });
                        }}
                        className="px-4 py-2 rounded-xl bg-[#dc2626] text-white text-xs font-black flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" /> Öğrenci Ekle
                      </button>
                    </div>
                  </div>

                  {/* Arama ve Filtre Çubuğu */}
                  <div className="bg-white rounded-2xl p-4 border space-y-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Öğrenci adı, veli adı, telefon veya servis adresi ara..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: 'all', label: `Tümü (${students.length})` },
                        {
                          id: 'shuttle',
                          label: `Servis Kullananlar (${students.filter((s) => s.usesShuttle).length})`
                        },
                        {
                          id: 'overdue',
                          label: `Aidatı Gecikenler (${overdueStudents.length})`
                        },
                        {
                          id: 'siblings',
                          label: `Kardeş Kayıtları (${students.filter((s) => isSiblingStudent(s)).length})`
                        }
                      ].map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setStudentFilter(f.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            studentFilter === f.id
                              ? 'bg-[#0f0f10] text-white'
                              : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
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
                        {filteredStudents.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-8 text-center text-neutral-500 text-sm">
                              Arama veya filtreye uygun öğrenci bulunamadı.
                            </td>
                          </tr>
                        ) : (
                          filteredStudents.map((s) => {
                            const fee = getStudentFeeStatus(s);
                            const grp = groups.find((g) => g.id === s.groupId);
                            const waUrl = getWhatsAppReminderUrl(s);
                            const hasHealth = Boolean(s.healthNote || s.healthReportUrl);
                            const sibling = isSiblingStudent(s);
                            return (
                              <tr key={s.id}>
                                <td className="p-4 flex items-center gap-3">
                                  {s.photoUrl ? (
                                    <img
                                      src={s.photoUrl}
                                      alt={s.name}
                                      className="w-10 h-10 rounded-xl object-cover border"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-xl bg-[#0f0f10] text-white flex items-center justify-center font-black text-xs">
                                      {s.name.slice(0, 2).toUpperCase()}
                                    </div>
                                  )}
                                  <div>
                                    <div className="font-bold flex items-center gap-1.5 flex-wrap">
                                      <span>{s.name}</span>
                                      {sibling && (
                                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black">
                                          Kardeş Kaydı
                                        </span>
                                      )}
                                      {s.usesShuttle && (
                                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black">
                                          Servis +{Number(s.shuttleFee) || 0} ₺
                                        </span>
                                      )}
                                      {hasHealth && (
                                        <button
                                          onClick={() => setHealthModalStudent(s)}
                                          className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-black inline-flex items-center gap-1 hover:bg-red-200"
                                        >
                                          <HeartPulse className="w-3 h-3" /> Sağlık / Rapor
                                        </button>
                                      )}
                                    </div>
                                    <div className="text-xs text-neutral-500">
                                      {s.parentName} • {s.parentPhone}
                                    </div>
                                    {s.usesShuttle && s.shuttleAddress && (
                                      <div className="text-[11px] text-blue-700 flex items-center gap-1 mt-0.5">
                                        <MapPin className="w-3 h-3 shrink-0" />
                                        <span>{s.shuttleAddress}</span>
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td className="p-4 text-xs">{grp?.name || '-'}</td>
                                <td className="p-4 text-xs">{formatDateTR(s.startDate)}</td>
                                <td className="p-4 text-xs font-bold">{fee.paidCount} Dönem</td>
                                <td className="p-4 text-xs">
                                  <span
                                    className={`px-2 py-1 rounded-full font-black ${
                                      fee.isOverdue
                                        ? 'bg-red-100 text-red-700'
                                        : 'bg-emerald-100 text-emerald-700'
                                    }`}
                                  >
                                    {fee.isOverdue
                                      ? `${Math.abs(fee.daysLeft)} gün gecikti`
                                      : `${fee.daysLeft} gün kaldı`}
                                  </span>
                                </td>
                                <td className="p-4 text-right space-x-1 whitespace-nowrap">
                                  <button
                                    onClick={() => handleRecordPayment(s.id)}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                                  >
                                    Aidat Al
                                  </button>
                                  {waUrl && (
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="WhatsApp Ödeme Hatırlatma Gönder"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366] hover:bg-emerald-600 text-white text-xs font-bold"
                                    >
                                      <Send className="w-3 h-3" /> WP Hatırlat
                                    </a>
                                  )}
                                  <button
                                    onClick={() => setHistoryModalStudent(s)}
                                    className="px-2.5 py-1.5 rounded-lg bg-neutral-100 text-xs font-bold"
                                  >
                                    Geçmiş
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleResetParentPassword(s.parentPhone, s.parentName)
                                    }
                                    title="Veli Şifresini Sıfırla"
                                    className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 text-xs font-bold"
                                  >
                                    Şifre Sıfırla
                                  </button>
                                  <button
                                    onClick={() => {
                                      setStudentPhotoPreview(s.photoUrl || '');
                                      setModalUsesShuttle(Boolean(s.usesShuttle));
                                      setStudentModal({ open: true, data: s });
                                    }}
                                    className="p-1.5 rounded-lg hover:bg-neutral-100"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => confirmDeleteStudent(s)}
                                    title="Öğrenciyi Sil"
                                    className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ÖDEME BİLDİRİMLERİ */}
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
                                  className={`px-3 py-1 rounded-full text-xs font-black ${
                                    n.status === 'approved'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-red-100 text-red-700'
                                  }`}
                                >
                                  {n.status === 'approved' ? 'Onaylandı' : 'Reddedildi'}
                                </span>
                              )}
                              <button
                                onClick={() => handleDeleteNotification(n.id)}
                                title="Bildirimi Sil / Kaldır"
                                className="p-2 rounded-xl hover:bg-red-50 text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ANTRENÖRLER */}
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

              {/* SPONSORLAR */}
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

              {/* MESAJLAR */}
              {adminTab === 'messages' && (
                <div className="space-y-4">
                  <h2 className="text-lg font-black">Gelen Mesajlar & Sohbetler</h2>
                  {messages.length === 0 ? (
                    <div className="bg-white p-8 rounded-2xl border text-center text-neutral-500 text-sm">
                      Henüz mesaj bulunmuyor.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((m) => {
                        const thread = getMessageThread(m);
                        return (
                          <div key={m.id} className="bg-white rounded-2xl p-5 border space-y-3">
                            <div className="flex items-center justify-between gap-2 text-xs pb-2 border-b">
                              <div>
                                <span className="font-black text-sm">{m.senderName}</span>
                                {m.senderPhone && (
                                  <span className="text-neutral-500 ml-2">{m.senderPhone}</span>
                                )}
                                <span className="ml-2 px-2 py-0.5 rounded-full bg-neutral-100 text-[10px] font-bold">
                                  {m.source}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-neutral-400">{formatDateTR(m.date)}</span>
                                <button
                                  onClick={() => handleDeleteMessage(m.id)}
                                  title="Mesajı Sil"
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                              {thread.map((t) => (
                                <div
                                  key={t.id}
                                  className={`p-3 rounded-2xl text-xs max-w-[85%] ${
                                    t.sender === 'admin'
                                      ? 'bg-[#0f0f10] text-white ml-auto'
                                      : 'bg-neutral-100 text-[#0f0f10] mr-auto'
                                  }`}
                                >
                                  <div className="font-black text-[10px] opacity-75 mb-0.5">
                                    {t.sender === 'admin' ? 'Yönetim' : t.name} • {formatDateTR(t.date)}
                                  </div>
                                  <div>{t.text}</div>
                                </div>
                              ))}
                            </div>

                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleAppendReply(
                                  m.id,
                                  'admin',
                                  currentAdmin.fullName || 'Yönetim',
                                  e.target.reply.value
                                );
                                e.target.reset();
                              }}
                              className="flex gap-2"
                            >
                              <input
                                name="reply"
                                required
                                placeholder="Sohbete yanıt yazın..."
                                className="flex-1 px-3 py-2 rounded-xl border text-xs"
                              />
                              <button
                                type="submit"
                                className="px-4 py-2 rounded-xl bg-[#0f0f10] hover:bg-[#dc2626] text-white text-xs font-bold flex items-center gap-1"
                              >
                                <Send className="w-3.5 h-3.5" /> Yanıtla
                              </button>
                            </form>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* DUYURULAR & TOPLU WHATSAPP ŞABLONLARI */}
              {adminTab === 'announcements' && (
                <div className="space-y-4">
                  <form onSubmit={handleAddAnnouncement} className="bg-white rounded-2xl p-5 border space-y-3">
                    <h2 className="font-black">Yeni Duyuru Yayınla</h2>
                    <input
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      required
                      placeholder="Duyuru Başlığı"
                      className="w-full px-3 py-2 rounded-xl border text-sm"
                    />
                    <textarea
                      value={annContent}
                      onChange={(e) => setAnnContent(e.target.value)}
                      required
                      rows={3}
                      placeholder="Duyuru içeriği..."
                      className="w-full px-3 py-2 rounded-xl border text-sm"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#dc2626] hover:bg-red-700 text-white text-xs font-black"
                    >
                      Yayınla
                    </button>
                  </form>

                  {/* Hızlı Toplu WhatsApp Mesaj Şablonları */}
                  <div className="bg-white rounded-2xl p-5 border space-y-3">
                    <div className="font-black text-sm">Hızlı Toplu WhatsApp Şablonları</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyTemplate(
                            'Hava Durumu / İptal',
                            `📢 *${siteSettings.academyName}*\n\nDeğerli velilerimiz, olumsuz hava koşulları nedeniyle bugünkü antrenmanımız iptal edilmiştir. Telafi günü ayrıca bildirilecektir. ⚽`
                          )
                        }
                        className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" /> Hava Durumu İptal Şablonu
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyTemplate(
                            'Saat Hatırlatma',
                            `📢 *${siteSettings.academyName}*\n\nDeğerli velilerimiz, antrenmanlarımız planlanan saatlerde Üniversite Yolu kapalı tesisimizde yapılacaktır. Çocuklarımızın en az 10 dakika öncesinde hazır bulunmasını rica ederiz. ⚽`
                          )
                        }
                        className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" /> Antrenman Hatırlatma
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyTemplate(
                            'Aidat Hatırlatma',
                            `📢 *${siteSettings.academyName}*\n\nDeğerli velilerimiz, aylık aidat ödemelerinizi veli panelimiz üzerinden kontrol edebilir ve ödeme bildirimi oluşturabilirsiniz.\nIBAN: ${bankInfo.iban}\nTeşekkür ederiz. ⚽`
                          )
                        }
                        className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" /> Genel Aidat Hatırlatma
                      </button>
                    </div>
                  </div>

                  {announcements.length === 0 ? (
                    <div className="bg-white p-8 rounded-2xl border text-center text-neutral-500 text-sm">
                      Henüz yayınlanmış duyuru bulunmuyor.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {announcements.map((a) => (
                        <div key={a.id} className="bg-white rounded-2xl p-4 border flex justify-between items-start gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black">{a.title}</span>
                              <span className="text-[11px] text-neutral-400">{formatDateTR(a.date)}</span>
                            </div>
                            <div className="text-xs text-neutral-600">{a.content}</div>
                            <button
                              type="button"
                              onClick={() => handleCopyAnnouncementForWP(a.title, a.content)}
                              className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#25D366]/15 hover:bg-[#25D366]/25 text-emerald-800 text-[11px] font-bold"
                            >
                              <Copy className="w-3 h-3" /> WP Grubu İçin Kopyala
                            </button>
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
                  )}
                </div>
              )}

              {/* BANKA BİLGİLERİ */}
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

              {/* SİTE & ANA SAYFA AYARLARI */}
              {adminTab === 'site' && (
                <form
                  onSubmit={handleSaveSiteSettings}
                  className="bg-white rounded-2xl p-6 border max-w-3xl space-y-5"
                >
                  <div>
                    <h2 className="text-lg font-black">Site, Logo & Ana Sayfa Ayarları</h2>
                    <p className="text-xs text-neutral-500">
                      2M logonuzu yükleyebilir, ana sayfa yazılarını, telefon ve WhatsApp bağlantılarını dilediğiniz gibi düzenleyebilirsiniz.
                    </p>
                  </div>

                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-neutral-50 border">
                    {siteSettings.logoUrl ? (
                      <img
                        src={siteSettings.logoUrl}
                        alt="2M Logo"
                        className="w-16 h-16 rounded-xl object-contain bg-white border p-1"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-[#dc2626] text-white flex items-center justify-center font-black text-xl">
                        2M
                      </div>
                    )}
                    <div className="space-y-1">
                      <div className="text-sm font-black">Kulüp Logosu (2M)</div>
                      <div className="flex flex-wrap gap-2">
                        <label className="px-3 py-1.5 rounded-lg bg-[#0f0f10] text-white text-xs font-bold cursor-pointer">
                          Logo Yükle
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              handlePhotoFileChange(e, (url) =>
                                setSiteSettings((prev) => ({ ...prev, logoUrl: url }))
                              )
                            }
                            className="hidden"
                          />
                        </label>
                        {siteSettings.logoUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setSiteSettings((prev) => ({ ...prev, logoUrl: '' }))
                            }
                            className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold"
                          >
                            Logoyu Kaldır
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-neutral-500">Akademi Adı</label>
                      <input name="academyName" defaultValue={siteSettings.academyName} required className="w-full px-3 py-2 rounded-xl border text-sm mt-1" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-neutral-500">Slogan</label>
                      <input name="tagline" defaultValue={siteSettings.tagline} className="w-full px-3 py-2 rounded-xl border text-sm mt-1" />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-neutral-500">Sezon Rozet Metni</label>
                    <input name="seasonBadge" defaultValue={siteSettings.seasonBadge} className="w-full px-3 py-2 rounded-xl border text-sm mt-1" />
                  </div>

                  <div className="space-y-3 pt-2 border-t">
                    <div className="text-sm font-black">Ana Sayfa Hero & Misyon</div>
                    <input name="missionTitle" defaultValue={mission.title} required placeholder="Ana Başlık" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <textarea name="missionSubtitle" defaultValue={mission.subtitle} rows={2} placeholder="Alt Açıklama" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    <div>
                      <label className="text-xs font-bold text-neutral-500">Misyon Maddeleri (her satıra 1 madde)</label>
                      <textarea
                        name="missionPoints"
                        defaultValue={mission.points.join('\n')}
                        rows={4}
                        className="w-full px-3 py-2 rounded-xl border text-sm mt-1"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t">
                    <div className="text-sm font-black">İletişim & WhatsApp Numaraları</div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input name="phone1Label" defaultValue={siteSettings.phone1Label} placeholder="1. Kişi Adı" className="w-full px-3 py-2 rounded-xl border text-sm" />
                      <input name="phone1" defaultValue={siteSettings.phone1} placeholder="1. Telefon" className="w-full px-3 py-2 rounded-xl border text-sm" />
                      <input name="whatsapp1" defaultValue={siteSettings.whatsapp1} placeholder="1. WhatsApp (9055...)" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input name="phone2Label" defaultValue={siteSettings.phone2Label} placeholder="2. Kişi Adı" className="w-full px-3 py-2 rounded-xl border text-sm" />
                      <input name="phone2" defaultValue={siteSettings.phone2} placeholder="2. Telefon" className="w-full px-3 py-2 rounded-xl border text-sm" />
                      <input name="whatsapp2" defaultValue={siteSettings.whatsapp2} placeholder="2. WhatsApp (9054...)" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <input name="address" defaultValue={siteSettings.address} placeholder="Tesis Adresi" className="w-full px-3 py-2 rounded-xl border text-sm" />
                      <input name="instagram" defaultValue={siteSettings.instagram} placeholder="Instagram (@...)" className="w-full px-3 py-2 rounded-xl border text-sm" />
                    </div>
                  </div>

                  <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#dc2626] hover:bg-red-700 text-white text-sm font-black">
                    Değişiklikleri Kaydet
                  </button>
                </form>
              )}

              {/* YÖNETİCİLER */}
              {adminTab === 'admins' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2 className="text-lg font-black">Yönetici Hesapları</h2>
                      <p className="text-xs text-neutral-500">
                        Yönetici paneline giriş yapacak kullanıcı adı ve şifreleri buradan belirleyebilirsiniz.
                      </p>
                    </div>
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
      {healthModalStudent && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black flex items-center gap-2">
                <HeartPulse className="w-5 h-5 text-[#dc2626]" /> {healthModalStudent.name} - Sağlık Bilgisi
              </h3>
              <button onClick={() => setHealthModalStudent(null)}><X className="w-5 h-5" /></button>
            </div>
            {healthModalStudent.healthNote ? (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-sm text-neutral-800">
                <div className="text-[10px] font-black uppercase text-[#dc2626] mb-1">Veli Notu</div>
                {healthModalStudent.healthNote}
              </div>
            ) : (
              <div className="text-xs text-neutral-500">Sağlık notu girilmemiş.</div>
            )}
            {healthModalStudent.healthReportUrl ? (
              <div className="space-y-2">
                <div className="text-xs font-black text-neutral-500 uppercase">Sağlık Raporu</div>
                <img
                  src={healthModalStudent.healthReportUrl}
                  alt="Sağlık Raporu"
                  className="w-full rounded-2xl border object-contain max-h-[55vh]"
                />
              </div>
            ) : (
              <div className="text-xs text-neutral-500">Sağlık raporu yüklenmemiş.</div>
            )}
            <button
              onClick={() => setHealthModalStudent(null)}
              className="w-full py-2.5 rounded-xl bg-[#0f0f10] text-white text-sm font-bold"
            >
              Kapat
            </button>
          </div>
        </div>
      )}

      {deleteConfirmStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-red-100 text-red-600 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black">Öğrenciyi Sil</h3>
            <p className="text-xs text-neutral-600">
              <b>{deleteConfirmStudent.name}</b> adlı öğrenciyi silmek istediğinize emin misiniz?
            </p>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmStudent(null)}
                className="flex-1 py-2.5 rounded-xl bg-neutral-100 text-sm font-bold"
              >
                Vazgeç
              </button>
              <button
                onClick={handleDeleteStudentConfirmed}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {groupModal.open && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveGroup} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-black">{groupModal.data ? 'Grubu Düzenle' : 'Yeni Grup'}</h3>
              <button type="button" onClick={() => setGroupModal({ open: false, data: null })}><X className="w-5 h-5" /></button>
            </div>
            <input name="name" required defaultValue={groupModal.data?.name || ''} placeholder="Grup Adı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="ageRange" required defaultValue={groupModal.data?.ageRange || ''} placeholder="Yaş Aralığı (Örn: 6–8 Yaş)" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="days" required defaultValue={groupModal.data?.days || 'Cumartesi - Pazar'} placeholder="Antrenman Günleri" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="time" required defaultValue={groupModal.data?.time || '11:00 - 12:00'} placeholder="Antrenman Saatleri" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="location" required defaultValue={groupModal.data?.location || 'Üniversite Yolu Kapalı Tesis'} placeholder="Tesis" className="w-full px-3 py-2 rounded-xl border text-sm" />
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
                <label className="text-[10px] font-bold text-neutral-500">Kayıt / Başlangıç Tarihi</label>
                <input name="startDate" type="date" required defaultValue={studentModal.data?.startDate || todayISO()} className="w-full px-3 py-2 rounded-xl border text-sm" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-neutral-500">Aylık Aidat (TL)</label>
                <input name="monthlyFee" type="number" required defaultValue={studentModal.data?.monthlyFee || 2500} className="w-full px-3 py-2 rounded-xl border text-sm" />
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-2">
              <label className="flex items-center gap-2 text-xs font-black text-blue-900 cursor-pointer">
                <input
                  name="usesShuttle"
                  type="checkbox"
                  checked={modalUsesShuttle}
                  onChange={(e) => setModalUsesShuttle(e.target.checked)}
                  className="w-4 h-4 accent-[#dc2626]"
                />
                Servis Kullanıyor (Ek Ücret)
              </label>
              {modalUsesShuttle && (
                <div className="space-y-2 pt-1">
                  <div>
                    <label className="text-[10px] font-bold text-blue-700">Aylık Servis Ücreti (TL)</label>
                    <input
                      name="shuttleFee"
                      type="number"
                      defaultValue={studentModal.data?.shuttleFee || 0}
                      placeholder="Örn: 750"
                      className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-blue-700">Servis Adresi (Alınacak/Bırakılacak Yer)</label>
                    <textarea
                      name="shuttleAddress"
                      rows={2}
                      defaultValue={studentModal.data?.shuttleAddress || ''}
                      placeholder="Mahalle, sokak, bina no / tarif..."
                      className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white text-sm"
                    />
                  </div>
                </div>
              )}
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
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-neutral-50 border">
              {coachPhotoPreview ? (
                <img src={coachPhotoPreview} alt="Önizleme" className="w-12 h-12 rounded-xl object-cover border" />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#0f0f10] text-white flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
              )}
              <label className="px-3 py-1.5 rounded-lg bg-[#0f0f10] text-white text-xs font-bold cursor-pointer">
                Fotoğraf Seç
                <input type="file" accept="image/*" onChange={(e) => handlePhotoFileChange(e, setCoachPhotoPreview)} className="hidden" />
              </label>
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
              <label className="px-3 py-1.5 rounded-lg bg-[#0f0f10] text-white text-xs font-bold cursor-pointer">
                Logo Seç
                <input type="file" accept="image/*" onChange={(e) => handlePhotoFileChange(e, setSponsorLogoPreview)} className="hidden" />
              </label>
            </div>
            <input name="name" required defaultValue={sponsorModal.data?.name || ''} placeholder="Sponsor Firma Adı" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="tier" required defaultValue={sponsorModal.data?.tier || 'Resmi Sponsor'} placeholder="Sponsorluk Türü" className="w-full px-3 py-2 rounded-xl border text-sm" />
            <input name="website" defaultValue={sponsorModal.data?.website || ''} placeholder="Web Sitesi / Instagram (opsiyonel)" className="w-full px-3 py-2 rounded-xl border text-sm" />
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
                  <div key={p.id} className="p-3 rounded-xl bg-neutral-50 border text-xs flex justify-between">
                    <div>
                      <div className="font-bold">{p.note}</div>
                      <div className="text-neutral-500">{formatDateTR(p.date)}</div>
                    </div>
                    <div className="font-black text-emerald-700">{p.amount} ₺</div>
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
    </div>
  );
}
