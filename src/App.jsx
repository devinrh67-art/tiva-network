```react
import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, Users, CreditCard, Receipt, FileText, 
  Settings, LogOut, Plus, Search, MapPin, Image as ImageIcon,
  CheckCircle, XCircle, AlertTriangle, Send, Server, Trash2, Edit,
  Bell, Info, Wifi, DollarSign, ArrowUpRight, ArrowDownRight, ShieldCheck
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged, 
  signOut 
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc 
} from 'firebase/firestore';

// --- INITIAL MOCK DATA (Fallback jika Firestore belum terhubung) ---
const INITIAL_PACKAGES = [
  { id: 'p1', name: '5 Mbps', price: 125000 },
  { id: 'p2', name: '10 Mbps', price: 160000 },
  { id: 'p3', name: '15 Mbps', price: 190000 },
];

const INITIAL_CUSTOMERS = [
  { id: 'c1', name: 'Budi Santoso', phone: '628123456789', address: 'Jl. Merdeka No. 10', packageId: 'p2', status: 'Aktif', joinDate: '2026-05-15', odpCode: 'ODP-TVA-001', mapUrl: 'https://maps.google.com', ktpPhoto: null, housePhoto: null },
  { id: 'c2', name: 'Siti Aminah', phone: '628987654321', address: 'Perum Indah Blok B/2', packageId: 'p1', status: 'Isolir', joinDate: '2026-04-10', odpCode: 'ODP-TVA-002', mapUrl: '', ktpPhoto: null, housePhoto: null },
  { id: 'c3', name: 'Andi Irawan', phone: '628111222333', address: 'Jl. Sudirman 45', packageId: 'p3', status: 'Putus', joinDate: '2026-01-05', odpCode: 'ODP-TVA-003', mapUrl: '', ktpPhoto: null, housePhoto: null },
];

const INITIAL_USERS = [
  { id: 'u1', username: 'admin', password: '123', role: 'Super Admin' }
];

// --- FIREBASE INITIALIZATION ---
let db = null;
let auth = null;
let appId = 'default-tiva-app';
let isFirebaseAvailable = false;

if (typeof __firebase_config !== 'undefined' && __firebase_config) {
  try {
    const firebaseConfig = JSON.parse(__firebase_config);
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    appId = typeof __app_id !== 'undefined' ? __app_id : 'default-tiva-app';
    isFirebaseAvailable = true;
  } catch (e) {
    console.error("Firebase initialization failed:", e);
  }
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseAvailable);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Real-time states
  const [users, setUsers] = useState(INITIAL_USERS);
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  
  // Toast notification state
  const [toast, setToast] = useState(null);
  // Custom confirmation modal state
  const [confirmModal, setConfirmModal] = useState(null);

  // Helper to trigger custom elegant toasts
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Safe confirm helper
  const triggerConfirm = (message, onConfirm) => {
    setConfirmModal({ message, onConfirm });
  };

  // Firebase Auth & Sync
  useEffect(() => {
    if (!isFirebaseAvailable) {
      // Fallback state recovery from sessionStorage for no-Firebase mode
      const savedUser = sessionStorage.getItem('tiva_user');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth failed, trying anonymous:", err);
        try {
          await signInAnonymously(auth);
        } catch (anonErr) {
          showToast("Koneksi database terganggu. Menggunakan mode luring.", "warning");
        }
      } finally {
        setAuthLoading(false);
      }
    };

    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Recover user session profile
        const savedProfile = sessionStorage.getItem('tiva_user');
        if (savedProfile) {
          setCurrentUser(JSON.parse(savedProfile));
        }
      } else {
        setCurrentUser(null);
        sessionStorage.removeItem('tiva_user');
      }
    });

    return () => unsubscribe();
  }, []);

  // Sync data with Firestore if user authenticated
  useEffect(() => {
    if (!isFirebaseAvailable || !auth?.currentUser) return;

    // Listen to customers
    const customersCol = collection(db, 'artifacts', appId, 'public', 'data', 'customers');
    const unsubCustomers = onSnapshot(customersCol, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (data.length > 0) setCustomers(data);
    }, (error) => console.error("Customers sync error:", error));

    // Listen to payments
    const paymentsCol = collection(db, 'artifacts', appId, 'public', 'data', 'payments');
    const unsubPayments = onSnapshot(paymentsCol, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPayments(data.sort((a, b) => new Date(b.date) - new Date(a.date)));
    }, (error) => console.error("Payments sync error:", error));

    // Listen to expenses
    const expensesCol = collection(db, 'artifacts', appId, 'public', 'data', 'expenses');
    const unsubExpenses = onSnapshot(expensesCol, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setExpenses(data.sort((a, b) => new Date(b.date) - new Date(a.date)));
    }, (error) => console.error("Expenses sync error:", error));

    // Listen to users
    const usersCol = collection(db, 'artifacts', appId, 'public', 'data', 'users');
    const unsubUsers = onSnapshot(usersCol, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      if (data.length > 0) setUsers(data);
    }, (error) => console.error("Users sync error:", error));

    return () => {
      unsubCustomers();
      unsubPayments();
      unsubExpenses();
      unsubUsers();
    };
  }, [auth?.currentUser]);

  // Handle Login & Session Persistence
  const handleLogin = (username, password) => {
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    if (user) {
      setCurrentUser(user);
      sessionStorage.setItem('tiva_user', JSON.stringify(user));
      showToast(`Selamat datang kembali, ${user.username}!`, 'success');
    } else {
      showToast('Username atau password salah!', 'error');
    }
  };

  const handleLogout = async () => {
    triggerConfirm("Apakah Anda yakin ingin keluar dari sistem?", async () => {
      setCurrentUser(null);
      sessionStorage.removeItem('tiva_user');
      if (isFirebaseAvailable && auth) {
        await signOut(auth);
      }
      showToast("Berhasil keluar dari akun.", "info");
    });
  };

  // Database helpers
  const handleAddOrUpdateCustomer = async (customerData) => {
    if (isFirebaseAvailable && db) {
      const customersCol = collection(db, 'artifacts', appId, 'public', 'data', 'customers');
      try {
        if (customerData.id) {
          const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'customers', customerData.id);
          await setDoc(docRef, customerData);
          showToast("Data pelanggan berhasil diperbarui!");
        } else {
          const newDocRef = doc(customersCol);
          const finalData = { ...customerData, id: newDocRef.id };
          await setDoc(newDocRef, finalData);
          showToast("Pelanggan baru berhasil ditambahkan!");
        }
      } catch (err) {
        showToast("Gagal menyimpan data ke server.", "error");
      }
    } else {
      // Local fallback
      if (customerData.id) {
        setCustomers(customers.map(c => c.id === customerData.id ? customerData : c));
        showToast("Data pelanggan diperbarui (Luring).");
      } else {
        const newCust = { ...customerData, id: 'c_' + Date.now() };
        setCustomers([...customers, newCust]);
        showToast("Pelanggan ditambahkan (Luring).");
      }
    }
  };

  const handleDeleteCustomer = async (id) => {
    triggerConfirm("Anda yakin ingin menghapus pelanggan ini selamanya?", async () => {
      if (isFirebaseAvailable && db) {
        try {
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'customers', id));
          showToast("Pelanggan berhasil dihapus.");
        } catch (err) {
          showToast("Gagal menghapus pelanggan dari server.", "error");
        }
      } else {
        setCustomers(customers.filter(c => c.id !== id));
        showToast("Pelanggan dihapus (Luring).");
      }
    });
  };

  const handleAddPayment = async (newPayment) => {
    if (isFirebaseAvailable && db) {
      try {
        const paymentsCol = collection(db, 'artifacts', appId, 'public', 'data', 'payments');
        const newDocRef = doc(paymentsCol);
        await setDoc(newDocRef, { ...newPayment, id: newDocRef.id });
        showToast("Pembayaran berhasil dicatat.");
      } catch (err) {
        showToast("Gagal mencatat pembayaran ke server.", "error");
      }
    } else {
      setPayments([newPayment, ...payments]);
      showToast("Pembayaran disimpan (Luring).");
    }
  };

  const handleAddExpense = async (newExpense) => {
    if (isFirebaseAvailable && db) {
      try {
        const expensesCol = collection(db, 'artifacts', appId, 'public', 'data', 'expenses');
        const newDocRef = doc(expensesCol);
        await setDoc(newDocRef, { ...newExpense, id: newDocRef.id });
        showToast("Pengeluaran berhasil dicatat.");
      } catch (err) {
        showToast("Gagal mencatat pengeluaran ke server.", "error");
      }
    } else {
      setExpenses([newExpense, ...expenses]);
      showToast("Pengeluaran disimpan (Luring).");
    }
  };

  const handleDeleteExpense = async (id) => {
    triggerConfirm("Hapus catatan pengeluaran ini?", async () => {
      if (isFirebaseAvailable && db) {
        try {
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'expenses', id));
          showToast("Catatan pengeluaran dihapus.");
        } catch (err) {
          showToast("Gagal menghapus pengeluaran dari server.", "error");
        }
      } else {
        setExpenses(expenses.filter(e => e.id !== id));
        showToast("Pengeluaran dihapus (Luring).");
      }
    });
  };

  const handleAddSystemUser = async (newUser) => {
    if (isFirebaseAvailable && db) {
      try {
        const usersCol = collection(db, 'artifacts', appId, 'public', 'data', 'users');
        const newDocRef = doc(usersCol);
        await setDoc(newDocRef, { ...newUser, id: newDocRef.id });
        showToast("User admin berhasil ditambahkan!");
      } catch (err) {
        showToast("Gagal menambahkan user ke database.", "error");
      }
    } else {
      setUsers([...users, newUser]);
      showToast("User ditambahkan (Luring).");
    }
  };

  const handleDeleteSystemUser = async (id) => {
    triggerConfirm("Hapus user admin ini?", async () => {
      if (isFirebaseAvailable && db) {
        try {
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', id));
          showToast("User admin berhasil dihapus.");
        } catch (err) {
          showToast("Gagal menghapus user dari server.", "error");
        }
      } else {
        setUsers(users.filter(u => u.id !== id));
        showToast("User dihapus (Luring).");
      }
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="relative w-20 h-20 mb-4">
          <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
          <div className="absolute inset-2 rounded-full border-4 border-emerald-500/10 border-t-emerald-400 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
          <Server className="absolute inset-0 m-auto text-indigo-400 w-8 h-8 animate-pulse" />
        </div>
        <h3 className="text-white text-lg font-bold tracking-wider">TIVA NETWORK</h3>
        <p className="text-slate-400 text-xs mt-1">Mengamankan koneksi & database...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} toast={toast} showToast={showToast} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': 
        return <Dashboard customers={customers} payments={payments} expenses={expenses} showToast={showToast} />;
      case 'customers': 
        return <CustomerManager customers={customers} onSave={handleAddOrUpdateCustomer} onDelete={handleDeleteCustomer} packages={INITIAL_PACKAGES} showToast={showToast} />;
      case 'billing': 
        return <BillingManager customers={customers} payments={payments} onPay={handleAddPayment} packages={INITIAL_PACKAGES} showToast={showToast} />;
      case 'expenses': 
        return <ExpenseManager expenses={expenses} onAdd={handleAddExpense} onDelete={handleDeleteExpense} showToast={showToast} />;
      case 'reports': 
        return <Reports payments={payments} expenses={expenses} />;
      case 'settings': 
        return <SettingsManager users={users} onAddUser={handleAddSystemUser} onDeleteUser={handleDeleteSystemUser} currentUser={currentUser} showToast={showToast} />;
      default: 
        return <Dashboard customers={customers} payments={payments} expenses={expenses} showToast={showToast} />;
    }
  };

  return (
    <div className="flex h-screen bg-[#0B0F19] font-sans text-slate-100 overflow-hidden">
      
      {/* Toast Alert System */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 animate-bounce duration-300">
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl backdrop-blur-md border ${
            toast.type === 'error' ? 'bg-red-950/90 text-red-200 border-red-500/30' : 
            toast.type === 'warning' ? 'bg-amber-950/90 text-amber-200 border-amber-500/30' :
            toast.type === 'info' ? 'bg-sky-950/90 text-sky-200 border-sky-500/30' :
            'bg-emerald-950/90 text-emerald-200 border-emerald-500/30'
          }`}>
            {toast.type === 'error' && <XCircle className="text-red-400 w-5 h-5 flex-shrink-0" />}
            {toast.type === 'warning' && <AlertTriangle className="text-amber-400 w-5 h-5 flex-shrink-0" />}
            {toast.type === 'info' && <Info className="text-sky-400 w-5 h-5 flex-shrink-0" />}
            {toast.type === 'success' && <CheckCircle className="text-emerald-400 w-5 h-5 flex-shrink-0" />}
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Confirmation Modal System */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#121826] border border-slate-800 p-6 rounded-2xl shadow-2xl max-w-md w-full animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-amber-400 mb-4">
              <AlertTriangle className="w-8 h-8" />
              <h4 className="text-lg font-bold text-slate-100">Konfirmasi Aksi</h4>
            </div>
            <p className="text-slate-300 text-sm mb-6 leading-relaxed">{confirmModal.message}</p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 text-sm font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-xl transition-all"
              >
                Batal
              </button>
              <button 
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(null);
                }}
                className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-500/25 transition-all"
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className="w-64 bg-[#0F1422] border-r border-slate-800/80 text-slate-300 flex flex-col shadow-2xl z-10">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800/60 bg-[#0C0F1A]/80">
          <div className="relative">
            <div className="absolute -inset-1 rounded-lg bg-gradient-to-r from-indigo-500 to-emerald-500 opacity-60 blur-sm"></div>
            <div className="relative bg-slate-900 p-2 rounded-lg border border-indigo-500/30">
              <Wifi className="text-indigo-400 w-6 h-6 animate-pulse" />
            </div>
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-wider bg-gradient-to-r from-indigo-200 via-slate-100 to-emerald-200 bg-clip-text text-transparent">TIVA NETWORK</h1>
            <p className="text-[10px] font-bold text-slate-500 tracking-widest flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400 inline" /> CLOUD SECURED
            </p>
          </div>
        </div>
        
        <nav className="flex-1 py-6 px-4 space-y-2 overflow-y-auto">
          <NavItem icon={<LayoutDashboard />} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <NavItem icon={<Users />} label="Pelanggan" active={activeTab === 'customers'} onClick={() => setActiveTab('customers')} />
          <NavItem icon={<CreditCard />} label="Pembayaran" active={activeTab === 'billing'} onClick={() => setActiveTab('billing')} />
          <NavItem icon={<Receipt />} label="Pengeluaran" active={activeTab === 'expenses'} onClick={() => setActiveTab('expenses')} />
          <NavItem icon={<FileText />} label="Laporan" active={activeTab === 'reports'} onClick={() => setActiveTab('reports')} />
          <NavItem icon={<Settings />} label="Pengaturan" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </nav>
        
        <div className="p-4 border-t border-slate-800/60 bg-[#0C101B]">
          <div className="flex items-center gap-3 mb-4 p-2 bg-slate-800/20 rounded-xl border border-slate-800/40">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-700 flex items-center justify-center font-bold text-white shadow-md shadow-indigo-500/20">
              {currentUser.username.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">{currentUser.role}</p>
              <p className="text-sm font-bold text-slate-200 truncate">{currentUser.username}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 text-sm text-red-400 hover:text-white hover:bg-red-500/10 rounded-xl border border-red-500/10 transition-all duration-200"
          >
            <LogOut size={16} /> Logout Akun
          </button>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#0A0D16]">
        <header className="bg-[#0E121F]/80 backdrop-blur-md border-b border-slate-800/60 px-8 py-5 flex justify-between items-center z-10">
          <h2 className="text-xl font-bold bg-gradient-to-r from-slate-100 to-slate-300 bg-clip-text text-transparent capitalize flex items-center gap-3">
            {activeTab === 'billing' ? 'Manajemen Pembayaran & Tagihan' : 
             activeTab === 'customers' ? 'Sistem Manajemen Pelanggan' : 
             activeTab === 'settings' ? 'Konfigurasi Sistem & Server' : 
             activeTab === 'expenses' ? 'Arsip Pengeluaran Operasional' :
             activeTab === 'reports' ? 'Laporan Analisis Keuangan' : 
             activeTab}
          </h2>
          <div className="flex items-center gap-3 bg-slate-800/20 border border-slate-800/50 px-4 py-2 rounded-xl text-xs text-slate-400 font-semibold tracking-wide">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }) {
  const baseClass = "w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 text-sm font-semibold tracking-wide ";
  const activeClass = active 
    ? "bg-indigo-600/20 text-indigo-300 border-l-4 border-indigo-500 shadow-inner" 
    : "text-slate-400 hover:bg-slate-800/30 hover:text-slate-200";

  return (
    <button onClick={onClick} className={baseClass + activeClass}>
      {React.cloneElement(icon, { size: 18, className: active ? "text-indigo-400" : "text-slate-500" })}
      {label}
    </button>
  );
}

function LoginScreen({ onLogin, toast, showToast }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="min-h-screen bg-[#070913] flex items-center justify-center p-4 relative overflow-hidden">
      
      {/* Background decorations */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Toast Alert Inside Login */}
      {toast && (
        <div className="fixed top-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl backdrop-blur-md border ${
            toast.type === 'error' ? 'bg-red-950/90 text-red-200 border-red-500/30' : 'bg-emerald-950/90 text-emerald-200 border-emerald-500/30'
          }`}>
            {toast.type === 'error' ? <XCircle className="text-red-400 w-5 h-5 flex-shrink-0" /> : <CheckCircle className="text-emerald-400 w-5 h-5 flex-shrink-0" />}
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
        </div>
      )}

      <div className="relative bg-[#0E1220]/90 backdrop-blur-md p-8 md:p-10 rounded-3xl border border-slate-800/80 shadow-2xl w-full max-w-md">
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="absolute -inset-2 rounded-full bg-indigo-500 opacity-40 blur-md animate-pulse"></div>
            <div className="relative bg-indigo-600 p-4 rounded-2xl text-white shadow-lg shadow-indigo-500/30">
              <Server size={32} />
            </div>
          </div>
        </div>
        <h1 className="text-2xl font-black text-center text-slate-100 tracking-wider mb-1 bg-gradient-to-r from-slate-50 to-slate-300 bg-clip-text text-transparent">TIVA NETWORK</h1>
        <p className="text-center text-indigo-400 font-semibold mb-8 text-xs tracking-widest uppercase">ISP Billing System</p>
        
        <form onSubmit={(e) => { e.preventDefault(); onLogin(username, password); }} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Username</label>
            <input 
              type="text" 
              required
              value={username} 
              onChange={e => setUsername(e.target.value)}
              className="w-full px-4 py-3 bg-[#13192B] border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              placeholder="Masukkan username"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Password</label>
            <input 
              type="password" 
              required
              value={password} 
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-[#13192B] border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              placeholder="Masukkan password"
            />
          </div>
          <button 
            type="submit" 
            className="w-full py-3.5 bg-indigo-600 text-white rounded-xl font-bold tracking-wider hover:bg-indigo-500 transition-all duration-200 shadow-xl shadow-indigo-500/20 active:scale-[0.98]"
          >
            Masuk ke Panel Admin
          </button>
        </form>
        <p className="text-center text-slate-500 text-[10px] mt-6 tracking-wide font-medium">Default: username (admin) & password (123)</p>
      </div>
    </div>
  );
}

function Dashboard({ customers, payments, expenses }) {
  const activeCount = customers.filter(c => c.status === 'Aktif').length;
  const isolirCount = customers.filter(c => c.status === 'Isolir').length;
  const putusCount = customers.filter(c => c.status === 'Putus').length;

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const monthlyIncome = useMemo(() => payments
    .filter(p => {
      const d = new Date(p.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, p) => sum + p.amount, 0), [payments, currentMonth, currentYear]);

  const monthlyExpense = useMemo(() => expenses
    .filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, e) => sum + e.amount, 0), [expenses, currentMonth, currentYear]);

  const netProfit = monthlyIncome - monthlyExpense;

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Pelanggan Aktif" value={activeCount} icon={<CheckCircle className="text-emerald-400 w-6 h-6" />} color="emerald" />
        <StatCard title="Pelanggan Isolir" value={isolirCount} icon={<AlertTriangle className="text-amber-400 w-6 h-6" />} color="amber" />
        <StatCard title="Pelanggan Putus" value={putusCount} icon={<XCircle className="text-red-400 w-6 h-6" />} color="red" />
        <StatCard title="Total Pelanggan" value={customers.length} icon={<Users className="text-indigo-400 w-6 h-6" />} color="indigo" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="relative bg-[#0E1322] p-6 rounded-2xl border border-slate-800/80 overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <DollarSign size={80} />
          </div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              Pemasukan Bulan Ini
            </h3>
            <span className="flex items-center gap-1 text-emerald-400 text-xs bg-emerald-500/10 px-2 py-0.5 rounded-full font-bold">
              <ArrowUpRight size={14} /> Tagihan
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-100">{formatRp(monthlyIncome)}</p>
          <p className="text-xs text-slate-500 mt-2 font-medium">Dari total {payments.length} transaksi pembayaran</p>
        </div>
        
        <div className="relative bg-[#0E1322] p-6 rounded-2xl border border-slate-800/80 overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Receipt size={80} />
          </div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-400"></span>
              Pengeluaran Bulan Ini
            </h3>
            <span className="flex items-center gap-1 text-red-400 text-xs bg-red-500/10 px-2 py-0.5 rounded-full font-bold">
              <ArrowDownRight size={14} /> Biaya
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-100">{formatRp(monthlyExpense)}</p>
          <p className="text-xs text-slate-500 mt-2 font-medium">Biaya operasional & teknis</p>
        </div>

        <div className="relative bg-[#0E1322] p-6 rounded-2xl border border-slate-800/80 overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <ShieldCheck size={80} />
          </div>
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
              Laba Bersih
            </h3>
            <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-bold ${netProfit >= 0 ? 'text-indigo-400 bg-indigo-500/10' : 'text-red-400 bg-red-500/10'}`}>
              Netto
            </span>
          </div>
          <p className="text-3xl font-extrabold text-slate-100">{formatRp(netProfit)}</p>
          <p className="text-xs text-slate-500 mt-2 font-medium">Estimasi keuntungan bersih</p>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  const borderColors = {
    emerald: 'border-emerald-500/20 shadow-emerald-950/10',
    amber: 'border-amber-500/20 shadow-amber-950/10',
    red: 'border-red-500/20 shadow-red-950/10',
    indigo: 'border-indigo-500/20 shadow-indigo-950/10',
  };
  return (
    <div className={`bg-[#0E1322] p-6 rounded-2xl shadow-xl border ${borderColors[color]} flex items-center justify-between`}>
      <div>
        <p className="text-xs font-bold text-slate-400 tracking-wider uppercase mb-1">{title}</p>
        <p className="text-3xl font-black text-slate-100 tracking-tight">{value}</p>
      </div>
      <div className="w-12 h-12 rounded-xl bg-slate-800/40 border border-slate-700/30 flex items-center justify-center">
        {icon}
      </div>
    </div>
  );
}

function CustomerManager({ customers, onSave, onDelete, packages, showToast }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  const filtered = useMemo(() => customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.odpCode.toLowerCase().includes(searchTerm.toLowerCase())
  ), [customers, searchTerm]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="Cari nama atau ODP..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-[#0E1220] border border-slate-800 text-slate-200 placeholder-slate-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>
        <button 
          onClick={() => { setEditingCustomer(null); setIsModalOpen(true); }}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm tracking-wide shadow-lg shadow-indigo-500/20 transition-all duration-200"
        >
          <Plus size={18} /> Tambah Pelanggan
        </button>
      </div>

      <div className="bg-[#0E1322] rounded-2xl shadow-xl border border-slate-800/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#121828]/50 text-slate-400 text-xs tracking-wider uppercase">
                <th className="p-4 font-bold">Nama & Kontak</th>
                <th className="p-4 font-bold">Kode ODP</th>
                <th className="p-4 font-bold">Paket</th>
                <th className="p-4 font-bold">Status</th>
                <th className="p-4 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map(c => {
                const pkg = packages.find(p => p.id === c.packageId);
                return (
                  <tr key={c.id} className="hover:bg-slate-800/20 transition-colors">
                    <td className="p-4">
                      <p className="font-bold text-slate-100">{c.name}</p>
                      <p className="text-xs text-slate-400 font-semibold mt-0.5">{c.phone}</p>
                    </td>
                    <td className="p-4 text-sm font-mono text-indigo-400 font-semibold">{c.odpCode}</td>
                    <td className="p-4">
                      <span className="inline-block px-3 py-1 bg-indigo-500/10 text-indigo-400 rounded-lg text-xs font-bold tracking-wider">
                        {pkg?.name}
                      </span>
                    </td>
                    <td className="p-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="p-4 flex justify-end gap-1">
                      <button 
                        onClick={() => { setEditingCustomer(c); setIsModalOpen(true); }} 
                        className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all"
                      >
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={() => onDelete(c.id)} 
                        className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-12 text-center text-slate-500 font-semibold text-sm">Tidak ada data pelanggan ditemukan.</div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <CustomerFormModal 
          initialData={editingCustomer} 
          packages={packages} 
          onSave={(data) => {
            onSave(data);
            setIsModalOpen(false);
          }} 
          onClose={() => setIsModalOpen(false)} 
        />
      )}
    </div>
  );
}

function CustomerFormModal({ initialData, packages, onSave, onClose }) {
  const [formData, setFormData] = useState(initialData || {
    name: '', phone: '', address: '', packageId: packages[0].id, 
    status: 'Aktif', joinDate: new Date().toISOString().split('T')[0],
    odpCode: '', mapUrl: '', ktpPhoto: null, housePhoto: null
  });

  const handleChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});

  const handlePhotoUpload = (e, field) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setFormData({...formData, [field]: url});
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-[#0E1322] border border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl my-8 animate-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-800/60 flex justify-between items-center sticky top-0 bg-[#0E1322] rounded-t-2xl z-10">
          <h3 className="text-lg font-bold text-slate-100">{initialData ? 'Ubah Informasi Pelanggan' : 'Pendaftaran Pelanggan Baru'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200"><XCircle size={20} /></button>
        </div>
        
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">Nama Lengkap</label>
              <input required name="name" value={formData.name} onChange={handleChange} className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">No. WhatsApp</label>
              <input required name="phone" value={formData.phone} onChange={handleChange} placeholder="Contoh: 62812345678" className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">Alamat Lengkap</label>
              <textarea required name="address" value={formData.address} onChange={handleChange} rows="2" className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:outline-none"></textarea>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">Paket Layanan</label>
              <select name="packageId" value={formData.packageId} onChange={handleChange} className="w-full px-3 py-2.5 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:outline-none">
                {packages.map(p => <option key={p.id} value={p.id}>{p.name} - {formatRp(p.price)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">Status Pelanggan</label>
              <select name="status" value={formData.status} onChange={handleChange} className="w-full px-3 py-2.5 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:outline-none">
                <option value="Aktif">Aktif</option>
                <option value="Isolir">Isolir</option>
                <option value="Putus">Putus</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">Kode ODP</label>
              <input required name="odpCode" value={formData.odpCode} onChange={handleChange} placeholder="Contoh: ODP-TVA-001" className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">Tanggal Registrasi</label>
              <input type="date" name="joinDate" value={formData.joinDate} onChange={handleChange} className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">Link Google Maps (Lokasi Rumah)</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input name="mapUrl" value={formData.mapUrl} onChange={handleChange} placeholder="http://maps.google.com/..." className="w-full pl-10 pr-3 py-2.5 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:outline-none" />
                </div>
                {formData.mapUrl && (
                  <a href={formData.mapUrl} target="_blank" rel="noreferrer" className="px-4 py-2.5 bg-slate-800 text-slate-200 border border-slate-700 rounded-xl hover:bg-slate-700 transition-all text-xs font-bold flex items-center">
                    Buka Map
                  </a>
                )}
              </div>
            </div>
            
            <div className="border border-slate-800/60 rounded-xl p-4 bg-[#121727]/50">
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-2">Foto KTP Pelanggan</label>
              <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, 'ktpPhoto')} className="text-xs w-full file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600/10 file:text-indigo-400 hover:file:bg-indigo-600/20" />
              {formData.ktpPhoto && <img src={formData.ktpPhoto} alt="KTP" className="mt-3 h-24 w-auto rounded-lg object-cover shadow-lg border border-slate-700" />}
            </div>

            <div className="border border-slate-800/60 rounded-xl p-4 bg-[#121727]/50">
              <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-2">Foto Lokasi / Depan Rumah</label>
              <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, 'housePhoto')} className="text-xs w-full file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600/10 file:text-indigo-400 hover:file:bg-indigo-600/20" />
              {formData.housePhoto && <img src={formData.housePhoto} alt="Rumah" className="mt-3 h-24 w-auto rounded-lg object-cover shadow-lg border border-slate-700" />}
            </div>
          </div>
        </div>
        
        <div className="p-6 border-t border-slate-800/60 bg-[#121727]/30 rounded-b-2xl flex justify-end gap-3 sticky bottom-0">
          <button onClick={onClose} className="px-5 py-2.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 font-bold text-sm rounded-xl transition-all">Batal</button>
          <button onClick={() => onSave(formData)} className="px-5 py-2.5 bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-500 rounded-xl transition-all shadow-lg shadow-indigo-500/20">
            {initialData ? 'Simpan Perubahan' : 'Daftarkan Pelanggan'}
          </button>
        </div>
      </div>
    </div>
  );
}

function BillingManager({ customers, payments, onPay, packages, showToast }) {
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [isProrata, setIsProrata] = useState(false);
  const [prorataDays, setProrataDays] = useState(0);

  const customerObj = useMemo(() => customers.find(c => c.id === selectedCustomer), [customers, selectedCustomer]);
  const pkgObj = useMemo(() => customerObj ? packages.find(p => p.id === customerObj.packageId) : null, [customerObj, packages]);

  const billingAmount = useMemo(() => {
    if (!pkgObj) return 0;
    if (isProrata && prorataDays > 0) {
      return Math.round((pkgObj.price / 30) * prorataDays);
    }
    return pkgObj.price;
  }, [pkgObj, isProrata, prorataDays]);

  const handlePaySubmit = () => {
    if (!selectedCustomer) return showToast('Harap pilih pelanggan!', 'warning');
    const newPayment = {
      customerId: selectedCustomer,
      amount: billingAmount,
      date: new Date().toISOString(),
      type: isProrata ? `Prorata (${prorataDays} Hari)` : 'Penuh',
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear()
    };
    onPay(newPayment);
    setSelectedCustomer('');
    setIsProrata(false);
    setProrataDays(0);
  };

  const sendWaBill = (customer, pkg) => {
    const text = `Halo Bapak/Ibu *${customer.name}*,%0A%0APesan otomatis resmi dari *TIVA NETWORK*.%0A%0AInternet Anda untuk paket *${pkg.name}* bulan ini sebesar *${formatRp(pkg.price)}* sudah diterbitkan.%0A%0AMohon abaikan pemberitahuan ini jika Anda sudah melakukan transaksi pembayaran.%0A%0ATerima kasih telah bermitra bersama Tiva Network!`;
    window.open("https://wa.me/" + customer.phone + "?text=" + text, '_blank');
    showToast("Membuka WhatsApp API...");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-200">
      
      {/* LEFT: PAYMENT REGISTRATION */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-[#0E1322] p-6 rounded-2xl border border-slate-800/80 shadow-xl">
          <h3 className="text-base font-bold text-slate-200 mb-5 flex items-center gap-2">
            <CreditCard size={18} className="text-indigo-400"/> Pencatatan Pembayaran
          </h3>
          
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Pilih Pelanggan</label>
              <select 
                value={selectedCustomer} 
                onChange={e => setSelectedCustomer(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:outline-none text-sm"
              >
                <option value="">-- Cari Pelanggan --</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.odpCode})</option>)}
              </select>
            </div>

            {pkgObj && (
              <div className="p-4 bg-[#121727]/60 border border-slate-800/50 rounded-xl space-y-3.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-400">Paket Terdaftar:</span>
                  <span className="text-indigo-300">{pkgObj.name}</span>
                </div>
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-400">Harga Dasar:</span>
                  <span className="text-slate-200">{formatRp(pkgObj.price)}</span>
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-300 cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={isProrata} 
                      onChange={(e) => setIsProrata(e.target.checked)}
                      className="rounded border-slate-800 text-indigo-600 focus:ring-indigo-500/50 bg-[#13192B] w-4 h-4"
                    />
                    Kalkulasi Prorata (Tgl 1)
                  </label>
                  
                  {isProrata && (
                    <div className="mt-3 flex items-center gap-2.5 animate-in slide-in-from-top-1 duration-150">
                      <input 
                        type="number" 
                        min="1" max="31"
                        value={prorataDays || ''}
                        onChange={e => setProrataDays(Number(e.target.value))}
                        placeholder="Hari"
                        className="w-20 px-3 py-1.5 text-xs bg-[#13192B] border border-slate-800 text-slate-200 rounded-lg focus:outline-none"
                      />
                      <span className="text-[11px] font-semibold text-slate-500">hari aktif tersisa bulan ini</span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Tagihan:</span>
                  <span className="text-lg font-extrabold text-emerald-400">{formatRp(billingAmount)}</span>
                </div>
              </div>
            )}

            <button 
              onClick={handlePaySubmit}
              disabled={!selectedCustomer}
              className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Simpan Pembayaran Tunai
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT: BILL SENDING & TRANSACTIONS */}
      <div className="lg:col-span-2 space-y-8">
        
        {/* Send WhatsApp Bill Section */}
        <div className="bg-[#0E1322] rounded-2xl shadow-xl border border-slate-800/80 overflow-hidden">
          <div className="p-6 border-b border-slate-800/60 flex justify-between items-center">
            <h3 className="text-base font-bold text-slate-200 flex items-center gap-2">
              <Send size={18} className="text-emerald-400"/> Broadcast Tagihan WhatsApp
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#121828]/50 text-slate-400 text-xs tracking-wider uppercase border-b border-slate-800">
                  <th className="p-4 font-bold">Pelanggan</th>
                  <th className="p-4 font-bold">Paket</th>
                  <th className="p-4 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {customers.filter(c => c.status === 'Aktif' || c.status === 'Isolir').map(c => {
                  const pkg = packages.find(p => p.id === c.packageId);
                  return (
                    <tr key={c.id} className="hover:bg-slate-800/20">
                      <td className="p-4 text-sm font-bold text-slate-200">{c.name}</td>
                      <td className="p-4 text-xs font-semibold text-slate-400">{pkg?.name} ({formatRp(pkg?.price || 0)})</td>
                      <td className="p-4 text-right">
                        <button 
                          onClick={() => sendWaBill(c, pkg)}
                          className="px-3 py-1.5 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ml-auto"
                        >
                          <Send size={12} /> Kirim WhatsApp
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Payments Section */}
        <div className="bg-[#0E1322] rounded-2xl shadow-xl border border-slate-800/80 overflow-hidden">
          <div className="p-6 border-b border-slate-800/60">
            <h3 className="text-base font-bold text-slate-200">Arsip Transaksi Pembayaran Terbaru</h3>
          </div>
          <div>
            {payments.length === 0 ? (
              <p className="p-8 text-center text-slate-500 font-semibold text-sm">Belum ada transaksi terekam.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <tbody className="divide-y divide-slate-800/50">
                    {payments.slice(0, 5).map(p => {
                      const c = customers.find(cust => cust.id === p.customerId);
                      return (
                        <tr key={p.id} className="hover:bg-slate-800/10">
                          <td className="p-4">
                            <p className="text-sm font-bold text-slate-100">{c?.name || 'Pelanggan Terhapus'}</p>
                            <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{new Date(p.date).toLocaleString('id-ID')}</p>
                          </td>
                          <td className="p-4 text-xs font-semibold">
                            <span className="px-2.5 py-1 bg-slate-800 text-slate-400 rounded-lg uppercase tracking-wider">{p.type}</span>
                          </td>
                          <td className="p-4 text-right font-extrabold text-emerald-400">
                            +{formatRp(p.amount)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

function ExpenseManager({ expenses, onAdd, onDelete, showToast }) {
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!desc || !amount) return showToast('Harap lengkapi semua kolom!', 'warning');
    const newEx = { 
      description: desc, 
      amount: Number(amount), 
      date: new Date().toISOString() 
    };
    onAdd(newEx);
    setDesc('');
    setAmount('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-200">
      
      {/* Create Expense Form */}
      <div className="lg:col-span-1 bg-[#0E1322] p-6 rounded-2xl border border-slate-800/80 shadow-xl h-fit">
        <h3 className="text-base font-bold text-slate-200 mb-5 flex items-center gap-2">
          <Receipt size={18} className="text-red-400"/> Catat Pengeluaran Baru
        </h3>
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">Deskripsi / Item</label>
            <input required value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Contoh: Pembelian FO Cable 2 Roll" className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 tracking-wider uppercase mb-1.5">Jumlah Pengeluaran (IDR)</label>
            <input required type="number" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Misal: 450000" className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
          </div>
          <button type="submit" className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold text-sm tracking-wide rounded-xl shadow-lg shadow-red-500/10 transition-all">
            Simpan Catatan Kas Keluar
          </button>
        </form>
      </div>

      {/* Expense History Table */}
      <div className="lg:col-span-2 bg-[#0E1322] rounded-2xl shadow-xl border border-slate-800/80 overflow-hidden">
        <div className="p-6 border-b border-slate-800/60">
          <h3 className="text-base font-bold text-slate-200">Arsip Pengeluaran</h3>
        </div>
        <div className="overflow-x-auto">
          {expenses.length === 0 ? (
            <p className="p-8 text-center text-slate-500 font-semibold text-sm">Tidak ditemukan data pengeluaran.</p>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#121828]/50 text-slate-400 text-xs tracking-wider uppercase border-b border-slate-800">
                  <th className="p-4 font-bold">Tanggal</th>
                  <th className="p-4 font-bold">Deskripsi Item</th>
                  <th className="p-4 font-bold text-right">Jumlah</th>
                  <th className="p-4 font-bold text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {expenses.map(e => (
                  <tr key={e.id} className="hover:bg-slate-800/10">
                    <td className="p-4 text-xs font-bold text-slate-400">{new Date(e.date).toLocaleDateString('id-ID')}</td>
                    <td className="p-4 text-sm font-bold text-slate-100">{e.description}</td>
                    <td className="p-4 text-right font-bold text-red-400">-{formatRp(e.amount)}</td>
                    <td className="p-4 text-center">
                      <button onClick={() => onDelete(e.id)} className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function Reports({ payments, expenses }) {
  const currentYear = new Date().getFullYear();
  const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  
  const reportData = useMemo(() => months.map((m, i) => {
    const inc = payments.filter(p => new Date(p.date).getMonth() === i && new Date(p.date).getFullYear() === currentYear).reduce((a,b)=>a+b.amount, 0);
    const exp = expenses.filter(e => new Date(e.date).getMonth() === i && new Date(e.date).getFullYear() === currentYear).reduce((a,b)=>a+b.amount, 0);
    return { month: m, income: inc, expense: exp, profit: inc - exp };
  }), [payments, expenses, currentYear]);

  const totalIncYear = reportData.reduce((a,b) => a + b.income, 0);
  const totalExpYear = reportData.reduce((a,b) => a + b.expense, 0);
  const totalProfitYear = totalIncYear - totalExpYear;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-tr from-indigo-900 to-indigo-700 text-white p-6 rounded-2xl border border-indigo-500/20 shadow-xl">
          <p className="text-indigo-200 text-xs font-bold uppercase tracking-wider mb-1">Akumulasi Pendapatan {currentYear}</p>
          <p className="text-3xl font-black tracking-tight">{formatRp(totalIncYear)}</p>
        </div>
        <div className="bg-gradient-to-tr from-red-950 to-red-800 text-white p-6 rounded-2xl border border-red-500/20 shadow-xl">
          <p className="text-red-200 text-xs font-bold uppercase tracking-wider mb-1">Akumulasi Pengeluaran {currentYear}</p>
          <p className="text-3xl font-black tracking-tight">{formatRp(totalExpYear)}</p>
        </div>
        <div className="bg-gradient-to-tr from-emerald-900 to-emerald-700 text-white p-6 rounded-2xl border border-emerald-500/20 shadow-xl">
          <p className="text-emerald-200 text-xs font-bold uppercase tracking-wider mb-1">Hasil Bersih {currentYear}</p>
          <p className="text-3xl font-black tracking-tight">{formatRp(totalProfitYear)}</p>
        </div>
      </div>

      <div className="bg-[#0E1322] rounded-2xl shadow-xl border border-slate-800/80 overflow-hidden">
        <div className="p-6 border-b border-slate-800/60 flex justify-between items-center">
          <h3 className="text-base font-bold text-slate-200">Rangkuman Rekapitulasi Keuangan ({currentYear})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#121828]/50 text-slate-400 text-xs tracking-wider uppercase border-b border-slate-800">
                <th className="p-4 font-bold">Periode Bulan</th>
                <th className="p-4 font-bold text-right">Pendapatan</th>
                <th className="p-4 font-bold text-right">Pengeluaran</th>
                <th className="p-4 font-bold text-right">Laba/Rugi Bersih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {reportData.map((d, i) => (
                <tr key={i} className="hover:bg-slate-800/10">
                  <td className="p-4 font-bold text-slate-200">{d.month}</td>
                  <td className="p-4 text-right text-emerald-400 font-bold">{formatRp(d.income)}</td>
                  <td className="p-4 text-right text-red-400 font-bold">{formatRp(d.expense)}</td>
                  <td className={`p-4 text-right font-extrabold ${d.profit >= 0 ? 'text-indigo-400' : 'text-red-400'}`}>
                    {formatRp(d.profit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SettingsManager({ users, onAddUser, onDeleteUser, currentUser, showToast }) {
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isTestingMikrotik, setIsTestingMikrotik] = useState(false);

  const handleAddUserSubmit = (e) => {
    e.preventDefault();
    if(users.find(u => u.username.toLowerCase() === newUsername.toLowerCase())) return showToast('Username sudah terdaftar!', 'error');
    const newUser = { username: newUsername, password: newPassword, role: 'Admin' };
    onAddUser(newUser);
    setNewUsername(''); 
    setNewPassword('');
  };

  const handleTestMikrotik = () => {
    setIsTestingMikrotik(true);
    setTimeout(() => {
      setIsTestingMikrotik(false);
      showToast('Koneksi Mikrotik RouterOS sukses disimulasikan!');
    }, 2000);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in duration-200">
      
      {/* Admin User Management */}
      <div className="bg-[#0E1322] p-6 rounded-2xl shadow-xl border border-slate-800/80">
        <h3 className="text-base font-bold text-slate-200 mb-6 flex items-center gap-2">
          <Users size={18} className="text-indigo-400"/> Manajemen Akses Administrator
        </h3>
        
        <form onSubmit={handleAddUserSubmit} className="flex flex-col gap-3 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <input required value={newUsername} onChange={e=>setNewUsername(e.target.value)} placeholder="Username" className="flex-1 px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
            <input required type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Kata Sandi" className="flex-1 px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
          </div>
          <button type="submit" className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all">
            Tambahkan Administrator
          </button>
        </form>

        <div className="space-y-2.5">
          {users.map(u => (
            <div key={u.id} className="flex justify-between items-center p-3.5 border border-slate-800 bg-[#121828]/40 rounded-xl">
              <div>
                <p className="font-bold text-slate-200 text-sm">{u.username}</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-0.5">{u.role}</p>
              </div>
              {u.username !== 'admin' && (
                <button 
                  onClick={() => onDeleteUser(u.id)}
                  className="p-1.5 text-slate-500 hover:text-red-400 rounded-lg transition-all"
                >
                  <Trash2 size={16}/>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Mikrotik Config */}
      <div className="bg-[#0E1322] p-6 rounded-2xl shadow-xl border border-slate-800/80">
        <h3 className="text-base font-bold text-slate-200 mb-6 flex items-center gap-2">
          <Server size={18} className="text-indigo-400"/> Integrasi RouterOS Mikrotik
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Host IP Address / Domain</label>
            <input defaultValue="192.168.88.1" className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Port API</label>
            <input defaultValue="8728" className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl text-xs focus:outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">User API</label>
              <input defaultValue="admin" className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl text-xs focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Sandi API</label>
              <input type="password" defaultValue="******" className="w-full px-3 py-2 bg-[#13192B] border border-slate-800 text-slate-100 rounded-xl text-xs focus:outline-none" />
            </div>
          </div>
          <p className="text-[10px] text-slate-500 bg-[#121727]/50 p-3 rounded-lg border border-slate-800/80 leading-relaxed">
            *Fitur isolir otomatis via Mikrotik siap disimulasikan. Hubungi integrator untuk mengaktifkan sinkronisasi API ke RouterOS lokal Anda.
          </p>
          <button 
            onClick={handleTestMikrotik}
            disabled={isTestingMikrotik}
            className="w-full mt-4 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-lg transition-all disabled:opacity-50 flex justify-center items-center gap-2"
          >
            {isTestingMikrotik ? 'Menguji Autentikasi...' : 'Tes Koneksi & Simpan'}
          </button>
        </div>
      </div>
    </div>
  );
}

function formatRp(number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
}

function StatusBadge({ status }) {
  const styles = {
    Aktif: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    Isolir: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    Putus: 'bg-red-500/10 text-red-400 border-red-500/20',
  };
  return (
    <span className={`inline-block px-3 py-1 border rounded-lg text-xs font-bold tracking-wide ${styles[status] || ''}`}>
      {status}
    </span>
  );
}

```
