import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, Users, CreditCard, Receipt, FileText, 
  Settings, LogOut, Plus, Search, MapPin, Image as ImageIcon,
  CheckCircle, XCircle, AlertTriangle, Send, Server, Trash2, Edit
} from 'lucide-react';

// --- INITIAL MOCK DATA ---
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

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  const [users, setUsers] = useState(INITIAL_USERS);
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  
  const handleLogin = (username, password) => {
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      setCurrentUser(user);
    } else {
      alert('Username atau password salah!');
    }
  };

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard customers={customers} payments={payments} expenses={expenses} />;
      case 'customers': return <CustomerManager customers={customers} setCustomers={setCustomers} packages={INITIAL_PACKAGES} />;
      case 'billing': return <BillingManager customers={customers} payments={payments} setPayments={setPayments} packages={INITIAL_PACKAGES} />;
      case 'expenses': return <ExpenseManager expenses={expenses} setExpenses={setExpenses} />;
      case 'reports': return <Reports payments={payments} expenses={expenses} />;
      case 'settings': return <SettingsManager users={users} setUsers={setUsers} currentUser={currentUser} />;
      default: return <Dashboard customers={customers} payments={payments} expenses={expenses} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-800">
      <aside className="w-64 bg-indigo-900 text-white flex flex-col shadow-xl z-10">
        <div className="p-6 flex items-center gap-3 border-b border-indigo-800">
          <Server className="text-indigo-400 w-8 h-8" />
          <div>
            <h1 className="text-xl font-bold tracking-wider">TIVA NETWORK</h1>
            <p className="text-xs text-indigo-300">Billing System v1.0</p>
          </div>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          <NavItem icon={<LayoutDashboard />} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <NavItem icon={<Users />} label="Pelanggan" active={activeTab === 'customers'} onClick={() => setActiveTab('customers')} />
          <NavItem icon={<CreditCard />} label="Pembayaran" active={activeTab === 'billing'} onClick={() => setActiveTab('billing')} />
          <NavItem icon={<Receipt />} label="Pengeluaran" active={activeTab === 'expenses'} onClick={() => setActiveTab('expenses')} />
          <NavItem icon={<FileText />} label="Laporan" active={activeTab === 'reports'} onClick={() => setActiveTab('reports')} />
          <NavItem icon={<Settings />} label="Pengaturan" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </nav>
        
        <div className="p-4 border-t border-indigo-800 bg-indigo-950">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center font-bold">
              {currentUser.username.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">{currentUser.username}</p>
              <p className="text-xs text-indigo-400 truncate">{currentUser.role}</p>
            </div>
          </div>
          <button 
            onClick={() => setCurrentUser(null)}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm text-red-300 hover:text-white hover:bg-red-500/20 rounded-lg transition-colors"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm px-8 py-4 flex justify-between items-center z-0">
          <h2 className="text-2xl font-semibold text-slate-800 capitalize">
            {activeTab === 'billing' ? 'Pembayaran & Tagihan' : activeTab === 'customers' ? 'Manajemen Pelanggan' : activeTab === 'settings' ? 'Pengaturan Sistem' : activeTab}
          </h2>
          <div className="text-sm text-slate-500">
            {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }) {
  const baseClass = "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ";
  const activeClass = active 
    ? "bg-indigo-600 text-white shadow-md" 
    : "text-indigo-200 hover:bg-indigo-800/50 hover:text-white";

  return (
    <button onClick={onClick} className={baseClass + activeClass}>
      {React.cloneElement(icon, { size: 20 })}
      {label}
    </button>
  );
}

function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex justify-center mb-6">
          <div className="bg-indigo-100 p-4 rounded-full text-indigo-600">
            <Server size={40} />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-center text-slate-800 mb-2">Tiva Network</h1>
        <p className="text-center text-slate-500 mb-8 text-sm">Login ISP Billing System</p>
        
        <form onSubmit={(e) => { e.preventDefault(); onLogin(username, password); }} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
            <input 
              type="text" 
              value={username} 
              onChange={e => setUsername(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Masukkan username (admin)"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Masukkan password (123)"
            />
          </div>
          <button 
            type="submit" 
            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
          >
            Masuk
          </button>
        </form>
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

  const monthlyIncome = payments
    .filter(p => {
      const d = new Date(p.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, p) => sum + p.amount, 0);

  const monthlyExpense = expenses
    .filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard title="Total Pelanggan Aktif" value={activeCount} icon={<CheckCircle className="text-emerald-500" />} color="emerald" />
        <StatCard title="Pelanggan Isolir" value={isolirCount} icon={<AlertTriangle className="text-amber-500" />} color="amber" />
        <StatCard title="Pelanggan Putus" value={putusCount} icon={<XCircle className="text-red-500" />} color="red" />
        <StatCard title="Total Pelanggan" value={customers.length} icon={<Users className="text-indigo-500" />} color="indigo" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <CreditCard size={20} className="text-emerald-500" />
            Pendapatan Bulan Ini
          </h3>
          <p className="text-4xl font-bold text-slate-800">{formatRp(monthlyIncome)}</p>
          <p className="text-sm text-slate-500 mt-2">Dari total {payments.length} transaksi pembayaran</p>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Receipt size={20} className="text-red-500" />
            Pengeluaran Bulan Ini
          </h3>
          <p className="text-4xl font-bold text-slate-800">{formatRp(monthlyExpense)}</p>
          <p className="text-sm text-slate-500 mt-2">Biaya operasional & teknis</p>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  const bgColors = {
    emerald: 'bg-emerald-50',
    amber: 'bg-amber-50',
    red: 'bg-red-50',
    indigo: 'bg-indigo-50',
  };
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <p className="text-3xl font-bold text-slate-800">{value}</p>
      </div>
      <div className={"w-12 h-12 rounded-full " + bgColors[color] + " flex items-center justify-center"}>
        {icon}
      </div>
    </div>
  );
}

function CustomerManager({ customers, setCustomers, packages }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  const filtered = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.odpCode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSave = (customerData) => {
    if (editingCustomer) {
      setCustomers(customers.map(c => c.id === editingCustomer.id ? { ...customerData, id: c.id } : c));
    } else {
      setCustomers([...customers, { ...customerData, id: 'c' + Date.now() }]);
    }
    setIsModalOpen(false);
    setEditingCustomer(null);
  };

  const handleDelete = (id) => {
    if (confirm('Yakin ingin menghapus pelanggan ini?')) {
      setCustomers(customers.filter(c => c.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Cari nama atau ODP..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <button 
          onClick={() => { setEditingCustomer(null); setIsModalOpen(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-sm"
        >
          <Plus size={18} /> Tambah Pelanggan
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 text-sm">
                <th className="p-4 font-semibold">Nama & Kontak</th>
                <th className="p-4 font-semibold">Kode ODP</th>
                <th className="p-4 font-semibold">Paket</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const pkg = packages.find(p => p.id === c.packageId);
                return (
                  <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <p className="font-medium text-slate-800">{c.name}</p>
                      <p className="text-sm text-slate-500">{c.phone}</p>
                    </td>
                    <td className="p-4 text-sm font-mono text-slate-600">{c.odpCode}</td>
                    <td className="p-4">
                      <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">
                        {pkg?.name}
                      </span>
                    </td>
                    <td className="p-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="p-4 flex justify-end gap-2">
                      <button onClick={() => { setEditingCustomer(c); setIsModalOpen(true); }} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                        <Edit size={18} />
                      </button>
                      <button onClick={() => handleDelete(c.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-8 text-center text-slate-500">Tidak ada data pelanggan.</div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <CustomerFormModal 
          initialData={editingCustomer} 
          packages={packages} 
          onSave={handleSave} 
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
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl my-8">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white rounded-t-2xl z-10">
          <h3 className="text-xl font-bold text-slate-800">{initialData ? 'Edit Pelanggan' : 'Tambah Pelanggan Baru'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><XCircle size={24} /></button>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nama Lengkap</label>
              <input required name="name" value={formData.name} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">No. WhatsApp</label>
              <input required name="phone" value={formData.phone} onChange={handleChange} placeholder="628..." className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Alamat Lengkap</label>
              <textarea required name="address" value={formData.address} onChange={handleChange} rows="2" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500"></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Paket Layanan</label>
              <select name="packageId" value={formData.packageId} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500">
                {packages.map(p => <option key={p.id} value={p.id}>{p.name} - {formatRp(p.price)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select name="status" value={formData.status} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500">
                <option value="Aktif">Aktif</option>
                <option value="Isolir">Isolir</option>
                <option value="Putus">Putus</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kode ODP</label>
              <input required name="odpCode" value={formData.odpCode} onChange={handleChange} placeholder="ODP-XXX" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal Pasang</label>
              <input type="date" name="joinDate" value={formData.joinDate} onChange={handleChange} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Link Google Maps (Lokasi)</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input name="mapUrl" value={formData.mapUrl} onChange={handleChange} placeholder="http://maps.google.com/..." className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500" />
                </div>
                {formData.mapUrl && (
                  <a href={formData.mapUrl} target="_blank" rel="noreferrer" className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200">
                    Buka Map
                  </a>
                )}
              </div>
            </div>
            
            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
              <label className="block text-sm font-medium text-slate-700 mb-2">Foto KTP</label>
              <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, 'ktpPhoto')} className="text-sm w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
              {formData.ktpPhoto && <img src={formData.ktpPhoto} alt="KTP" className="mt-3 h-24 w-auto rounded object-cover shadow-sm" />}
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
              <label className="block text-sm font-medium text-slate-700 mb-2">Foto Depan Rumah</label>
              <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, 'housePhoto')} className="text-sm w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
              {formData.housePhoto && <img src={formData.housePhoto} alt="Rumah" className="mt-3 h-24 w-auto rounded object-cover shadow-sm" />}
            </div>
          </div>
        </div>
        
        <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-end gap-3 sticky bottom-0">
          <button onClick={onClose} className="px-5 py-2 text-slate-600 font-medium hover:bg-slate-200 rounded-lg transition-colors">Batal</button>
          <button onClick={() => onSave(formData)} className="px-5 py-2 bg-indigo-600 text-white font-medium hover:bg-indigo-700 rounded-lg transition-colors">
            {initialData ? 'Simpan Perubahan' : 'Tambah Pelanggan'}
          </button>
        </div>
      </div>
    </div>
  );
}

function BillingManager({ customers, payments, setPayments, packages }) {
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [isProrata, setIsProrata] = useState(false);
  const [prorataDays, setProrataDays] = useState(0);

  const customerObj = customers.find(c => c.id === selectedCustomer);
  const pkgObj = customerObj ? packages.find(p => p.id === customerObj.packageId) : null;

  const billingAmount = useMemo(() => {
    if (!pkgObj) return 0;
    if (isProrata && prorataDays > 0) {
      return Math.round((pkgObj.price / 30) * prorataDays);
    }
    return pkgObj.price;
  }, [pkgObj, isProrata, prorataDays]);

  const handlePay = () => {
    if (!selectedCustomer) return alert('Pilih pelanggan!');
    const newPayment = {
      id: 'pay' + Date.now(),
      customerId: selectedCustomer,
      amount: billingAmount,
      date: new Date().toISOString(),
      type: isProrata ? 'Prorata Tgl 1' : 'Penuh',
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear()
    };
    setPayments([newPayment, ...payments]);
    alert('Pembayaran berhasil dicatat!');
    setSelectedCustomer('');
    setIsProrata(false);
  };

  const sendWaBill = (customer, pkg) => {
    const text = "Halo Bapak/Ibu " + customer.name + ",%0A%0AIni adalah pesan otomatis dari *TIVA NETWORK*.%0AKami menginformasikan tagihan internet Anda untuk paket *" + pkg.name + "* bulan ini sebesar *" + formatRp(pkg.price) + "*.%0A%0AMohon abaikan pesan ini jika sudah melakukan pembayaran.%0ATerima kasih telah menggunakan layanan Tiva Network!";
    window.open("https://wa.me/" + customer.phone + "?text=" + text, '_blank');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <CreditCard size={20} className="text-indigo-600"/> Catat Pembayaran
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Pilih Pelanggan</label>
              <select 
                value={selectedCustomer} 
                onChange={e => setSelectedCustomer(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-indigo-500"
              >
                <option value="">-- Pilih --</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.odpCode})</option>)}
              </select>
            </div>

            {pkgObj && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Paket:</span>
                  <span className="font-semibold text-slate-800">{pkgObj.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Tarif Normal:</span>
                  <span className="font-semibold text-slate-800">{formatRp(pkgObj.price)}</span>
                </div>

                <div className="pt-2 mt-2 border-t border-slate-200">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={isProrata} 
                      onChange={(e) => setIsProrata(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    Hitung Prorata (untuk tgl 1)
                  </label>
                  
                  {isProrata && (
                    <div className="mt-2 flex items-center gap-2">
                      <input 
                        type="number" 
                        min="1" max="31"
                        value={prorataDays}
                        onChange={e => setProrataDays(e.target.value)}
                        placeholder="Jml Hari"
                        className="w-20 px-2 py-1 text-sm border border-slate-300 rounded"
                      />
                      <span className="text-xs text-slate-500">hari aktif s/d tgl 1</span>
                    </div>
                  )}
                </div>

                <div className="pt-4 flex justify-between items-center text-lg">
                  <span className="font-bold text-slate-700">Total:</span>
                  <span className="font-bold text-indigo-600">{formatRp(billingAmount)}</span>
                </div>
              </div>
            )}

            <button 
              onClick={handlePay}
              disabled={!selectedCustomer}
              className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Simpan Pembayaran
            </button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Send size={20} className="text-emerald-500"/> Kirim Tagihan
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-sm">
                  <th className="p-4 font-semibold">Pelanggan</th>
                  <th className="p-4 font-semibold">Paket</th>
                  <th className="p-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {customers.filter(c => c.status === 'Aktif' || c.status === 'Isolir').map(c => {
                  const pkg = packages.find(p => p.id === c.packageId);
                  return (
                    <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-4 font-medium text-slate-800">{c.name}</td>
                      <td className="p-4 text-sm text-slate-600">{pkg?.name} ({formatRp(pkg?.price || 0)})</td>
                      <td className="p-4 text-right">
                        <button 
                          onClick={() => sendWaBill(c, pkg)}
                          className="px-3 py-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ml-auto"
                        >
                          <Send size={14} /> Kirim WA
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h3 className="text-lg font-bold text-slate-800">Riwayat Pembayaran Terbaru</h3>
          </div>
          <div className="p-0">
            {payments.length === 0 ? (
              <p className="p-6 text-center text-slate-500">Belum ada transaksi pembayaran.</p>
            ) : (
              <table className="w-full text-left">
                <tbody>
                  {payments.slice(0, 5).map(p => {
                    const c = customers.find(cust => cust.id === p.customerId);
                    return (
                      <tr key={p.id} className="border-b border-slate-50 last:border-0">
                        <td className="p-4">
                          <p className="font-medium text-slate-800">{c?.name || 'Unknown'}</p>
                          <p className="text-xs text-slate-500">{new Date(p.date).toLocaleString('id-ID')}</p>
                        </td>
                        <td className="p-4 text-sm text-slate-600">
                          <span className="px-2 py-1 bg-slate-100 rounded-full text-xs">{p.type}</span>
                        </td>
                        <td className="p-4 text-right font-bold text-emerald-600">
                          +{formatRp(p.amount)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ExpenseManager({ expenses, setExpenses }) {
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    if (!desc || !amount) return;
    const newEx = { id: 'ex'+Date.now(), description: desc, amount: Number(amount), date: new Date().toISOString() };
    setExpenses([newEx, ...expenses]);
    setDesc('');
    setAmount('');
  };

  const handleDelete = (id) => {
    setExpenses(expenses.filter(e => e.id !== id));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Receipt size={20} className="text-red-500"/> Catat Pengeluaran
        </h3>
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Keterangan / Item</label>
            <input required value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Contoh: Beli kabel FO 1 Roll" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Jumlah (Rp)</label>
            <input required type="number" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="500000" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <button type="submit" className="w-full py-3 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors">
            Simpan Pengeluaran
          </button>
        </form>
      </div>

      <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-800">Daftar Pengeluaran</h3>
        </div>
        <div className="overflow-x-auto">
          {expenses.length === 0 ? (
            <p className="p-8 text-center text-slate-500">Belum ada data pengeluaran.</p>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-sm">
                  <th className="p-4 font-semibold">Tanggal</th>
                  <th className="p-4 font-semibold">Keterangan</th>
                  <th className="p-4 font-semibold text-right">Jumlah</th>
                  <th className="p-4 font-semibold text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map(e => (
                  <tr key={e.id} className="border-t border-slate-50">
                    <td className="p-4 text-sm text-slate-500">{new Date(e.date).toLocaleDateString('id-ID')}</td>
                    <td className="p-4 font-medium text-slate-800">{e.description}</td>
                    <td className="p-4 text-right font-semibold text-red-600">-{formatRp(e.amount)}</td>
                    <td className="p-4 text-center">
                      <button onClick={() => handleDelete(e.id)} className="text-slate-400 hover:text-red-600 transition-colors">
                        <Trash2 size={16} />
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
  
  const reportData = months.map((m, i) => {
    const inc = payments.filter(p => new Date(p.date).getMonth() === i && new Date(p.date).getFullYear() === currentYear).reduce((a,b)=>a+b.amount, 0);
    const exp = expenses.filter(e => new Date(e.date).getMonth() === i && new Date(e.date).getFullYear() === currentYear).reduce((a,b)=>a+b.amount, 0);
    return { month: m, income: inc, expense: exp, profit: inc - exp };
  });

  const totalIncYear = reportData.reduce((a,b) => a + b.income, 0);
  const totalExpYear = reportData.reduce((a,b) => a + b.expense, 0);
  const totalProfitYear = totalIncYear - totalExpYear;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-indigo-600 text-white p-6 rounded-2xl shadow-sm">
          <p className="text-indigo-200 text-sm mb-1">Total Pemasukan {currentYear}</p>
          <p className="text-3xl font-bold">{formatRp(totalIncYear)}</p>
        </div>
        <div className="bg-red-500 text-white p-6 rounded-2xl shadow-sm">
          <p className="text-red-200 text-sm mb-1">Total Pengeluaran {currentYear}</p>
          <p className="text-3xl font-bold">{formatRp(totalExpYear)}</p>
        </div>
        <div className="bg-emerald-500 text-white p-6 rounded-2xl shadow-sm">
          <p className="text-emerald-200 text-sm mb-1">Laba Bersih {currentYear}</p>
          <p className="text-3xl font-bold">{formatRp(totalProfitYear)}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-800">Laporan Keuangan Bulanan ({currentYear})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-600 text-sm">
                <th className="p-4 font-semibold">Bulan</th>
                <th className="p-4 font-semibold text-right">Pemasukan</th>
                <th className="p-4 font-semibold text-right">Pengeluaran</th>
                <th className="p-4 font-semibold text-right">Laba/Rugi</th>
              </tr>
            </thead>
            <tbody>
              {reportData.map((d, i) => (
                <tr key={i} className="border-t border-slate-50 hover:bg-slate-50">
                  <td className="p-4 font-medium text-slate-700">{d.month}</td>
                  <td className="p-4 text-right text-emerald-600">{formatRp(d.income)}</td>
                  <td className="p-4 text-right text-red-600">{formatRp(d.expense)}</td>
                  <td className={"p-4 text-right font-bold " + (d.profit >= 0 ? 'text-emerald-600' : 'text-red-600')}>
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

function SettingsManager({ users, setUsers, currentUser }) {
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isTestingMikrotik, setIsTestingMikrotik] = useState(false);

  const handleAddUser = (e) => {
    e.preventDefault();
    if(users.find(u => u.username === newUsername)) return alert('Username sudah ada!');
    const newUser = { id: 'u'+Date.now(), username: newUsername, password: newPassword, role: 'Admin' };
    setUsers([...users, newUser]);
    setNewUsername(''); setNewPassword('');
  };

  const handleTestMikrotik = () => {
    setIsTestingMikrotik(true);
    setTimeout(() => {
      setIsTestingMikrotik(false);
      alert('Berhasil terhubung ke Mikrotik (Simulasi)');
    }, 2000);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Users size={20} className="text-indigo-500"/> Manajemen Akun Aplikasi
        </h3>
        
        <form onSubmit={handleAddUser} className="flex gap-2 mb-6">
          <input required value={newUsername} onChange={e=>setNewUsername(e.target.value)} placeholder="Username Baru" className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <input required type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Password" className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">Tambah</button>
        </form>

        <div className="space-y-3">
          {users.map(u => (
            <div key={u.id} className="flex justify-between items-center p-3 border border-slate-100 bg-slate-50 rounded-lg">
              <div>
                <p className="font-semibold text-slate-800 text-sm">{u.username}</p>
                <p className="text-xs text-slate-500">{u.role}</p>
              </div>
              {u.username !== 'admin' && (
                <button 
                  onClick={() => setUsers(users.filter(user => user.id !== u.id))}
                  className="text-red-500 hover:text-red-700 text-sm"
                >
                  <Trash2 size={16}/>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Server size={20} className="text-indigo-500"/> Koneksi Mikrotik RouterOS
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">IP Address Mikrotik</label>
            <input defaultValue="192.168.88.1" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">API Port</label>
            <input defaultValue="8728" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">API Username</label>
              <input defaultValue="admin" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">API Password</label>
              <input type="password" defaultValue="******" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>
          <p className="text-xs text-slate-400 bg-slate-50 p-2 rounded border border-slate-100">
            *Fitur ini disimulasikan pada versi frontend. Untuk isolir otomatis via Mikrotik membutuhkan backend (NodeJS/PHP).
          </p>
          <button 
            onClick={handleTestMikrotik}
            disabled={isTestingMikrotik}
            className="w-full mt-4 py-2 bg-slate-800 text-white rounded-lg font-medium hover:bg-slate-900 transition-colors disabled:opacity-70 flex justify-center items-center gap-2"
          >
            {isTestingMikrotik ? 'Menghubungkan...' : 'Test Koneksi & Simpan'}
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
    Aktif: 'bg-emerald-100 text-emerald-700',
    Isolir: 'bg-amber-100 text-amber-700',
    Putus: 'bg-red-100 text-red-700',
  };
  const baseClass = 'inline-block px-3 py-1 rounded-full text-xs font-bold ';
  return (
    <span className={baseClass + (styles[status] || '')}>
      {status}
    </span>
  );
}
