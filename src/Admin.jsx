// ==========================================
// ==========================================
// 6. ADMIN PORTAL (ISOLATED COMPONENTS)
// ==========================================
// ==========================================

const AdminMiniCanvas = ({ nodes }) => {
  if (!nodes || nodes.length === 0) return <div className="text-gray-400 text-sm font-bold text-center p-4">Blank</div>;
  return (
    <div className="bg-gray-100 rounded-lg overflow-hidden border border-gray-200 flex justify-center py-2" style={{ transform: 'scale(0.8)', transformOrigin: 'top center' }}>
      <Stage width={240} height={360}>
        <Layer>
          {nodes.map(n => n.type === 'text' ? (
            <Text key={n.id} text={n.text} x={n.x} y={n.y} fontSize={n.fontSize} fill={n.fill} fontFamily={n.fontFamily} fontStyle="bold" rotation={n.rotation} scaleX={n.scaleX} scaleY={n.scaleY} />
          ) : (
            <KonvaNodeImage key={n.id} node={n} isReadOnly={true} />
          ))}
        </Layer>
      </Stage>
    </div>
  );
};

const AdminOrders = ({ token, onLogout }) => {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = async () => {
    try { const res = await axios.get(`${API_URL}/orders`, { headers: { Authorization: `Bearer ${token}` } }); setOrders(res.data); } 
    catch (err) { if (err.response?.status === 401) onLogout(); }
  };
  useEffect(() => { fetchOrders(); }, []);

  const updateStatus = async (id, status) => {
    await axios.put(`${API_URL}/orders/${id}/status`, { status }, { headers: { Authorization: `Bearer ${token}` } });
    fetchOrders();
  };

  return (
    <div>
      <h2 className="text-3xl font-black text-gray-900 mb-6">Order Pipeline</h2>
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="p-5 font-bold text-xs text-gray-400 uppercase whitespace-nowrap">Order Ref</th>
                <th className="p-5 font-bold text-xs text-gray-400 uppercase">Customer</th>
                <th className="p-5 font-bold text-xs text-gray-400 uppercase">Value</th>
                <th className="p-5 font-bold text-xs text-gray-400 uppercase">Status</th>
                <th className="p-5 font-bold text-xs text-gray-400 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map(order => (
                <tr key={order._id} className="hover:bg-gray-50 transition-colors">
                  <td className="p-5 font-mono text-sm font-black text-gray-900 whitespace-nowrap">{order.orderId}</td>
                  <td className="p-5"><div className="font-bold whitespace-nowrap">{order.customer.name}</div><div className="text-xs text-gray-500 font-bold whitespace-nowrap">{order.customer.phone} • {order.customer.deliveryMethod.toUpperCase()}</div></td>
                  <td className="p-5 font-black text-gray-900 whitespace-nowrap">{formatRs(order.pricing.total)}</td>
                  <td className="p-5">
                    <select className="border border-gray-200 rounded-lg px-3 py-2 text-sm font-bold bg-white outline-none cursor-pointer shadow-sm w-full min-w-[150px]" value={order.status} onChange={(e) => updateStatus(order._id, e.target.value)}>
                      {['Awaiting WhatsApp Slip', 'Paid', 'In Production', 'Ready', 'Dispatched', 'Completed'].map(s => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="p-5 text-right"><button onClick={() => setSelectedOrder(order)} className="bg-black text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-gray-800 whitespace-nowrap">View Design</button></td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan="5" className="p-8 text-center text-gray-500 font-bold">No orders found.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for viewing both Front & Back */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-8 relative">
            <button onClick={() => setSelectedOrder(null)} className="absolute top-6 right-6 p-2 bg-gray-100 rounded-full hover:bg-gray-200"><X size={20}/></button>
            <h3 className="text-2xl font-black mb-6">Production File: {selectedOrder.orderId}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h4 className="font-bold text-gray-500 uppercase tracking-widest text-xs mb-3 text-center">Front Design</h4>
                <AdminMiniCanvas nodes={selectedOrder.design.projectJsonData?.frontNodes} />
              </div>
              <div>
                <h4 className="font-bold text-gray-500 uppercase tracking-widest text-xs mb-3 text-center">Back Design</h4>
                <AdminMiniCanvas nodes={selectedOrder.design.projectJsonData?.backNodes} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const AdminSettings = ({ token }) => {
  const [settings, setSettings] = useState(null);
  useEffect(() => { axios.get(`${API_URL}/settings`, { headers: { Authorization: `Bearer ${token}` } }).then(res => setSettings(res.data)); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API_URL}/settings`, settings, { headers: { Authorization: `Bearer ${token}` } });
      alert("Settings successfully updated!");
    } catch (err) { alert("Failed to save."); }
  };

  if(!settings) return <div className="p-8 font-bold">Loading Settings...</div>;

  return (
    <div className="max-w-3xl">
      <h2 className="text-3xl font-black text-gray-900 mb-6">Platform Configuration</h2>
      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <h3 className="text-lg font-black border-b border-gray-100 pb-2">Pricing (LKR)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="block text-sm font-bold text-gray-600 mb-1">Base T-Shirt Price</label><input type="number" value={settings.baseTshirtPrice} onChange={e => setSettings({...settings, baseTshirtPrice: Number(e.target.value)})} className="w-full border border-gray-200 p-3 rounded-xl font-bold bg-gray-50 outline-none focus:ring-2 focus:ring-black"/></div>
            <div><label className="block text-sm font-bold text-gray-600 mb-1">Print Fee (Per Side)</label><input type="number" value={settings.printFeePerSide} onChange={e => setSettings({...settings, printFeePerSide: Number(e.target.value)})} className="w-full border border-gray-200 p-3 rounded-xl font-bold bg-gray-50 outline-none focus:ring-2 focus:ring-black"/></div>
            <div><label className="block text-sm font-bold text-gray-600 mb-1">Rush Order Fee</label><input type="number" value={settings.rushFee} onChange={e => setSettings({...settings, rushFee: Number(e.target.value)})} className="w-full border border-gray-200 p-3 rounded-xl font-bold bg-gray-50 outline-none focus:ring-2 focus:ring-black"/></div>
            <div><label className="block text-sm font-bold text-gray-600 mb-1">Delivery Fee</label><input type="number" value={settings.deliveryFee} onChange={e => setSettings({...settings, deliveryFee: Number(e.target.value)})} className="w-full border border-gray-200 p-3 rounded-xl font-bold bg-gray-50 outline-none focus:ring-2 focus:ring-black"/></div>
          </div>
        </div>
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <h3 className="text-lg font-black border-b border-gray-100 pb-2">Bank & Contact Details</h3>
          <div><label className="block text-sm font-bold text-gray-600 mb-1">WhatsApp Number (e.g. 947...)</label><input type="text" value={settings.whatsappNumber} onChange={e => setSettings({...settings, whatsappNumber: e.target.value})} className="w-full border border-gray-200 p-3 rounded-xl font-bold bg-gray-50 outline-none focus:ring-2 focus:ring-black"/></div>
          <div><label className="block text-sm font-bold text-gray-600 mb-1">Bank Account Details</label><textarea value={settings.bankDetails} onChange={e => setSettings({...settings, bankDetails: e.target.value})} className="w-full border border-gray-200 p-3 rounded-xl font-bold bg-gray-50 outline-none focus:ring-2 focus:ring-black h-32 resize-none"/></div>
        </div>
        <button type="submit" className="bg-black text-white px-8 py-4 rounded-xl font-black text-lg hover:bg-gray-800 shadow-lg flex items-center gap-2"><Save size={20}/> Save Configuration</button>
      </form>
    </div>
  );
};

const AdminLayout = () => {
  const [token, setToken] = useState(localStorage.getItem('cenzi_admin_token'));
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState('orders'); // orders, settings
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!token) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4 font-sans bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]">
        <form onSubmit={async (e) => { e.preventDefault(); try { const res = await axios.post(`${API_URL}/auth/login`, { password }); setToken(res.data.token); localStorage.setItem('cenzi_admin_token', res.data.token); } catch(err) { alert('Invalid Password'); } }} className="bg-white p-10 rounded-3xl shadow-xl w-full max-w-sm">
          <h2 className="text-2xl font-black mb-8 text-center">Secure Portal</h2>
          <input type="password" placeholder="Access Code" required className="w-full bg-gray-50 border border-gray-200 p-4 rounded-xl font-bold mb-6 text-center outline-none focus:ring-2 focus:ring-black tracking-[0.2em]" value={password} onChange={e => setPassword(e.target.value)} />
          <button type="submit" className="w-full bg-black text-white p-4 rounded-xl font-black shadow-md">Authenticate</button>
        </form>
      </div>
    );
  }

  const SidebarContent = () => (
    <>
      <h1 className="text-3xl font-black mb-12 tracking-tighter hidden md:block">CENZI.</h1>
      <nav className="space-y-2 flex-1">
        <button onClick={() => {setActiveTab('orders'); setMobileMenuOpen(false);}} className={`flex items-center gap-3 p-4 rounded-xl font-bold w-full text-left transition-colors ${activeTab === 'orders' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}><LayoutDashboard size={20}/> Pipeline</button>
        <button onClick={() => {setActiveTab('settings'); setMobileMenuOpen(false);}} className={`flex items-center gap-3 p-4 rounded-xl font-bold w-full text-left transition-colors ${activeTab === 'settings' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}><Settings size={20}/> Configuration</button>
      </nav>
      <button onClick={() => { localStorage.removeItem('cenzi_admin_token'); setToken(null); }} className="flex items-center gap-3 text-red-400 p-4 rounded-xl font-bold w-full text-left hover:bg-white/5 transition-colors mt-8">Logout</button>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex flex-col md:flex-row font-sans">
      {/* Mobile Admin Header */}
      <div className="md:hidden bg-[#0A0A0B] text-white p-4 flex justify-between items-center">
        <h1 className="text-xl font-black tracking-tighter">CENZI. ADMIN</h1>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2"><Menu size={24}/></button>
      </div>
      
      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#111112] text-white p-4 border-b border-gray-800">
           <SidebarContent />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="w-64 bg-[#0A0A0B] text-white p-6 hidden md:flex flex-col border-r border-gray-800">
        <SidebarContent />
      </aside>

      <main className="flex-1 p-4 md:p-10 overflow-auto w-full">
        {activeTab === 'orders' ? <AdminOrders token={token} onLogout={() => setToken(null)} /> : <AdminSettings token={token} />}
      </main>
    </div>
  );
};

// ==========================================
// 7. ROUTER CONFIGURATION
// ==========================================
export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/design" element={<EditorView />} />
          <Route path="/checkout" element={<CheckoutView />} />
          <Route path="/admin" element={<AdminLayout />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}