import { useState, useEffect, createContext, useContext } from 'react';
import { translations, Language } from './translations';
import { 
  Sprout, 
  UserPlus, 
  LogIn, 
  ShieldCheck, 
  LogOut, 
  PlusCircle, 
  ClipboardList, 
  Image as ImageIcon,
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
  ArrowLeft,
  RefreshCw,
  Languages
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const LanguageContext = createContext<{
  lang: Language;
  setLang: (l: Language) => void;
  t: typeof translations.en;
}>({
  lang: 'en',
  setLang: () => {},
  t: translations.en,
});

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [view, setView] = useState<'landing' | 'register' | 'login' | 'dashboard' | 'admin'>('landing');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const t = translations[lang];

  useEffect(() => {
    fetch('/api/me')
      .then(res => res.json())
      .then(data => {
        if (data.user) {
          setUser(data.user);
          setView(data.user.role === 'admin' ? 'admin' : 'dashboard');
        }
        setLoading(false);
      });
  }, []);

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    setUser(null);
    setView('landing');
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-stone-50 text-emerald-800 font-medium">Loading...</div>;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      <div className="min-h-screen bg-stone-50 font-sans text-stone-900">
        {/* Navigation */}
        <nav className="bg-emerald-800 text-white shadow-lg sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <div 
              className="flex items-center gap-2 cursor-pointer" 
              onClick={() => !user && setView('landing')}
            >
              <Sprout className="w-8 h-8 text-emerald-300" />
              <span className="text-xl font-bold tracking-tight">{t.title}</span>
            </div>
            
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-600 transition-colors text-sm font-medium"
              >
                <Languages className="w-4 h-4" />
                {lang === 'en' ? 'தமிழ்' : 'English'}
              </button>
              
              {user && (
                <div className="flex items-center gap-4">
                  <span className="hidden sm:inline text-emerald-100 text-sm">
                    {t.welcome}, {user.name}
                  </span>
                  <button 
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-600/20 hover:bg-red-600/40 transition-colors text-sm font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">{t.logout}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>

        <main className="max-w-6xl mx-auto px-4 py-8">
          <AnimatePresence mode="wait">
            {view === 'landing' && <LandingView setView={setView} />}
            {view === 'register' && <RegisterView setView={setView} />}
            {view === 'login' && <LoginView setView={setView} setUser={setUser} />}
            {view === 'dashboard' && <FarmerDashboard onLogout={handleLogout} />}
            {view === 'admin' && <AdminDashboard onLogout={handleLogout} />}
          </AnimatePresence>
        </main>

        <footer className="bg-stone-100 border-t border-stone-200 py-8 mt-auto">
          <div className="max-w-6xl mx-auto px-4 text-center text-stone-500 text-sm">
            <p>© {new Date().getFullYear()} {t.title}. {t.tagline}.</p>
          </div>
        </footer>
      </div>
    </LanguageContext.Provider>
  );
}

function LandingView({ setView }: { setView: any }) {
  const { t } = useContext(LanguageContext);
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="text-center py-12"
    >
      <div className="mb-8">
        <div className="inline-block p-4 bg-emerald-100 rounded-full mb-4">
          <Sprout className="w-16 h-16 text-emerald-700" />
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-emerald-900 mb-4">{t.title}</h1>
        <p className="text-xl text-stone-600 max-w-2xl mx-auto">{t.tagline}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto mt-12">
        <LandingButton 
          icon={<UserPlus className="w-8 h-8" />}
          title={t.farmer_reg}
          onClick={() => setView('register')}
          color="bg-emerald-600"
        />
        <LandingButton 
          icon={<LogIn className="w-8 h-8" />}
          title={t.farmer_login}
          onClick={() => setView('login')}
          color="bg-emerald-700"
        />
        <LandingButton 
          icon={<ShieldCheck className="w-8 h-8" />}
          title={t.admin_portal}
          onClick={() => setView('login')}
          color="bg-stone-800"
        />
      </div>
    </motion.div>
  );
}

function LandingButton({ icon, title, onClick, color }: any) {
  return (
    <button 
      onClick={onClick}
      className={`${color} text-white p-8 rounded-2xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all flex flex-col items-center gap-4 group`}
    >
      <div className="p-3 bg-white/10 rounded-xl group-hover:bg-white/20 transition-colors">
        {icon}
      </div>
      <span className="text-lg font-bold">{title}</span>
    </button>
  );
}

function RegisterView({ setView }: any) {
  const { t } = useContext(LanguageContext);
  const [formData, setFormData] = useState({ name: '', phone: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    const data = await res.json();
    if (data.success) setView('login');
    else setError(data.error);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-md mx-auto bg-white p-8 rounded-2xl shadow-xl border border-stone-100"
    >
      <button onClick={() => setView('landing')} className="flex items-center gap-2 text-stone-500 hover:text-emerald-700 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> {t.back}
      </button>
      <h2 className="text-2xl font-bold text-emerald-900 mb-6">{t.farmer_reg}</h2>
      {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm font-medium">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1">{t.name}</label>
          <input 
            required
            type="text" 
            className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1">{t.phone}</label>
          <input 
            required
            type="text" 
            className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
            value={formData.phone}
            onChange={e => setFormData({ ...formData, phone: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1">{t.password}</label>
          <input 
            required
            type="password" 
            className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
            value={formData.password}
            onChange={e => setFormData({ ...formData, password: e.target.value })}
          />
        </div>
        <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-md mt-4">
          {t.register}
        </button>
      </form>
    </motion.div>
  );
}

function LoginView({ setView, setUser }: any) {
  const { t } = useContext(LanguageContext);
  const [formData, setFormData] = useState({ phone: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    const data = await res.json();
    if (data.success) {
      setUser(data.user);
      setView(data.user.role === 'admin' ? 'admin' : 'dashboard');
    } else {
      setError(data.error);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-md mx-auto bg-white p-8 rounded-2xl shadow-xl border border-stone-100"
    >
      <button onClick={() => setView('landing')} className="flex items-center gap-2 text-stone-500 hover:text-emerald-700 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> {t.back}
      </button>
      <h2 className="text-2xl font-bold text-emerald-900 mb-6">{t.login}</h2>
      {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm font-medium">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1">{t.phone}</label>
          <input 
            required
            type="text" 
            className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
            value={formData.phone}
            onChange={e => setFormData({ ...formData, phone: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-stone-700 mb-1">{t.password}</label>
          <input 
            required
            type="password" 
            className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
            value={formData.password}
            onChange={e => setFormData({ ...formData, password: e.target.value })}
          />
        </div>
        <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-md mt-4">
          {t.login}
        </button>
      </form>
    </motion.div>
  );
}

function FarmerDashboard({ onLogout }: { onLogout: () => void }) {
  const { t } = useContext(LanguageContext);
  const [reports, setReports] = useState<any[]>([]);
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchReports = () => {
    fetch('/api/my-reports')
      .then(res => {
        if (res.status === 401) {
          onLogout();
          return null;
        }
        return res.json();
      })
      .then(data => {
        if (data) setReports(data?.reports || []);
      })
      .catch(err => console.error("Fetch error:", err));
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!description.trim()) return;
    
    setSubmitting(true);
    const formData = new FormData();
    formData.append('description', description);
    if (image) formData.append('image', image);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        body: formData
      });
      
      if (res.ok) {
        setDescription('');
        setImage(null);
        fetchReports();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to submit report");
      }
    } catch (err) {
      alert("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Report Form */}
      <div className="lg:col-span-1">
        <div className="bg-white p-6 rounded-2xl shadow-lg border border-stone-100 sticky top-24">
          <h2 className="text-xl font-bold text-emerald-900 mb-6 flex items-center gap-2">
            <PlusCircle className="w-5 h-5" /> {t.report_problem}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">{t.description}</label>
              <textarea 
                required
                className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all min-h-[120px]"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1">{t.upload_image}</label>
              <div className="relative group">
                <input 
                  type="file" 
                  accept="image/*"
                  className="hidden"
                  id="image-upload"
                  onChange={e => setImage(e.target.files?.[0] || null)}
                />
                <label 
                  htmlFor="image-upload"
                  className="flex flex-col items-center justify-center w-full p-4 border-2 border-dashed border-stone-200 rounded-xl cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition-all"
                >
                  <ImageIcon className="w-8 h-8 text-stone-400 mb-2 group-hover:text-emerald-500" />
                  <span className="text-sm text-stone-500 group-hover:text-emerald-600 font-medium">
                    {image ? image.name : t.upload_image}
                  </span>
                </label>
              </div>
            </div>
            <button 
              disabled={submitting}
              type="submit" 
              className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-md disabled:opacity-50"
            >
              {submitting ? '...' : t.submit}
            </button>
          </form>
        </div>
      </div>

      {/* Reports List */}
      <div className="lg:col-span-2">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-emerald-900 flex items-center gap-2">
            <ClipboardList className="w-6 h-6" /> {t.my_reports}
          </h2>
          <button 
            onClick={fetchReports}
            className="p-2 rounded-full hover:bg-stone-200 transition-colors text-stone-500"
            title="Refresh"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
        
        {reports.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl shadow-md text-center border border-stone-100">
            <p className="text-stone-500 font-medium">{t.no_reports}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {reports.map(report => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ReportCard({ report }: any) {
  const { lang, t } = useContext(LanguageContext);
  
  const statusColors: any = {
    'Pending': 'bg-amber-100 text-amber-700 border-amber-200',
    'Reviewed': 'bg-blue-100 text-blue-700 border-blue-200',
    'Solved': 'bg-emerald-100 text-emerald-700 border-emerald-200'
  };

  const statusIcons: any = {
    'Pending': <Clock className="w-4 h-4" />,
    'Reviewed': <AlertCircle className="w-4 h-4" />,
    'Solved': <CheckCircle2 className="w-4 h-4" />
  };

  const statusText: any = {
    'Pending': t.pending,
    'Reviewed': t.reviewed,
    'Solved': t.solved
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-md border border-stone-100 overflow-hidden"
    >
      <div className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${statusColors[report.status]}`}>
            {statusIcons[report.status]}
            {statusText[report.status]}
          </span>
          <span className="text-xs text-stone-400 font-medium">
            {new Date(report.created_at).toLocaleDateString(lang === 'en' ? 'en-US' : 'ta-IN')}
          </span>
        </div>
        
        <div className="flex flex-col md:flex-row gap-6">
          {report.image_path && (
            <div className="w-full md:w-48 h-48 rounded-xl overflow-hidden flex-shrink-0 border border-stone-100">
              <img 
                src={report.image_path} 
                alt="Problem" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
          <div className="flex-1">
            <p className="text-stone-700 leading-relaxed whitespace-pre-wrap mb-4">{report.description}</p>
            
            {report.admin_reply && (
              <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm mb-2">
                  <MessageSquare className="w-4 h-4" /> {t.admin_reply}
                </div>
                <p className="text-emerald-700 text-sm leading-relaxed">{report.admin_reply}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const { t } = useContext(LanguageContext);
  const [reports, setReports] = useState<any[]>([]);

  const fetchAllReports = () => {
    fetch('/api/all-reports')
      .then(res => {
        if (res.status === 401) {
          alert("Session expired or unauthorized. Please login again.");
          onLogout();
          return null;
        }
        return res.json();
      })
      .then(data => {
        if (data) setReports(data?.reports || []);
      })
      .catch(err => console.error("Fetch error:", err));
  };

  useEffect(() => {
    fetchAllReports();
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-emerald-900 flex items-center gap-2">
          <ShieldCheck className="w-6 h-6" /> {t.all_reports}
        </h2>
        <button 
          onClick={fetchAllReports}
          className="p-2 rounded-full hover:bg-stone-200 transition-colors text-stone-500"
          title="Refresh"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>
      
      {reports.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl shadow-md text-center border border-stone-100">
          <p className="text-stone-500 font-medium">{t.no_reports}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {reports.map(report => (
            <AdminReportCard key={report.id} report={report} onUpdate={fetchAllReports} />
          ))}
        </div>
      )}
    </div>
  );
}

function AdminReportCard({ report, onUpdate }: any) {
  const { t } = useContext(LanguageContext);
  const [status, setStatus] = useState(report.status);
  const [reply, setReply] = useState(report.admin_reply || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await fetch(`/api/reports/${report.id}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, admin_reply: reply })
    });
    setSaving(false);
    onUpdate();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-md border border-stone-100 overflow-hidden"
    >
      <div className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-stone-50">
          <div>
            <h3 className="font-bold text-emerald-900">{report.farmer_name}</h3>
            <p className="text-xs text-stone-500">{report.farmer_phone}</p>
          </div>
          <span className="text-xs text-stone-400 font-medium">
            {new Date(report.created_at).toLocaleString()}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            {report.image_path && (
              <div className="w-full h-64 rounded-xl overflow-hidden border border-stone-100">
                <img 
                  src={report.image_path} 
                  alt="Problem" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
            <p className="text-stone-700 text-sm leading-relaxed whitespace-pre-wrap">{report.description}</p>
          </div>

          <div className="bg-stone-50 p-6 rounded-2xl border border-stone-100 space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">{t.update_status}</label>
              <select 
                className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                value={status}
                onChange={e => setStatus(e.target.value)}
              >
                <option value="Pending">{t.pending}</option>
                <option value="Reviewed">{t.reviewed}</option>
                <option value="Solved">{t.solved}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">{t.reply}</label>
              <textarea 
                className="w-full px-4 py-2 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white min-h-[120px] text-sm"
                value={reply}
                onChange={e => setReply(e.target.value)}
                placeholder={t.admin_reply}
              />
            </div>
            <button 
              onClick={handleSave}
              disabled={saving}
              className="w-full bg-stone-800 text-white py-3 rounded-xl font-bold hover:bg-stone-900 transition-colors shadow-md disabled:opacity-50"
            >
              {saving ? '...' : t.save}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
