import { useState, useEffect } from 'react';
import Header from './components/Header';
import RuleItem from './components/RuleItem';
import Footer from './components/Footer'

const CLIENT_ID = import.meta.env.VITE_SF_CLIENT_ID;
const REDIRECT_URI = import.meta.env.VITE_SF_REDIRECT_URI;
const API_VERSION = 'v58.0';

export default function App() {
  const [auth, setAuth] = useState({ token: null, instanceUrl: null });
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [notification, setNotification] = useState(null);

  // --- OAUTH LOGIC ---
  useEffect(() => {
    const hash = window.location.hash;
    if (hash) {
      const params = new URLSearchParams(hash.substring(1));
      if (params.get('access_token')) {
        setAuth({
          token: decodeURIComponent(params.get('access_token')),
          instanceUrl: decodeURIComponent(params.get('instance_url')).replace(/\/$/, "")
        });
        window.history.replaceState(null, null, ' ');
      }
    }
  }, []);

  const login = () => window.location.href = `https://login.salesforce.com/services/oauth2/authorize?response_type=token&client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}`;
  
  const logout = () => {
    setAuth({ token: null, instanceUrl: null });
    setRules([]);
    showToast('Successfully logged out.', 'success');
  };

  // --- API LOGIC ---
  const showToast = (text, type) => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000); 
  };

  const fetchRules = async () => {
    setLoading(true);
    try {
      const query = "SELECT Id, ValidationName, Active FROM ValidationRule WHERE EntityDefinition.DeveloperName='Account'";
      const res = await fetch(`${auth.instanceUrl}/services/data/${API_VERSION}/tooling/query/?q=${encodeURIComponent(query)}`, { headers: { 'Authorization': `Bearer ${auth.token}` } });
      if (!res.ok) throw new Error('Failed to fetch validation rules. Check your query or CORS.');
      const data = await res.json();
      setRules(data.records.map(r => ({ ...r, stagedActive: r.Active, isModified: false })));
      showToast(`Successfully loaded ${data.records.length} rules.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally { setLoading(false); }
  };

  const deployChanges = async () => {
    const changes = rules.filter(r => r.isModified);
    if (!changes.length) return;
    setDeploying(true);
    try {
      await Promise.all(changes.map(async (rule) => {
        const getRes = await fetch(`${auth.instanceUrl}/services/data/${API_VERSION}/tooling/sobjects/ValidationRule/${rule.Id}`, { headers: { 'Authorization': `Bearer ${auth.token}` } });
        const ruleData = await getRes.json();
        const patchRes = await fetch(`${auth.instanceUrl}/services/data/${API_VERSION}/tooling/sobjects/ValidationRule/${rule.Id}`, {
          method: 'PATCH',
          headers: { 'Authorization': `Bearer ${auth.token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ Metadata: { ...ruleData.Metadata, active: rule.stagedActive } })
        });
        if (!patchRes.ok) throw new Error(`Deployment failed for ${rule.ValidationName}`);
      }));
      showToast('Successfully deployed all changes to Salesforce!', 'success');
      fetchRules(); 
    } catch (err) {
      showToast(err.message, 'error');
    } finally { setDeploying(false); }
  };

  // --- LOCAL STATE LOGIC ---
  const toggleRule = (id) => setRules(rules.map(r => r.Id === id ? { ...r, stagedActive: !r.stagedActive, isModified: !r.stagedActive !== r.Active } : r));
  const toggleAll = (state) => setRules(rules.map(r => ({ ...r, stagedActive: state, isModified: state !== r.Active })));
  const hasChanges = rules.some(r => r.isModified);

  // --- ICONS ---
  const Icons = {
    Spinner: () => <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>,
    Check: () => <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>,
    Code: () => <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path></svg>
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-800">
      
      {notification && (
        <div className={`fixed top-24 left-1/2 transform -translate-x-1/2 z-50 flex items-center px-6 py-3 rounded-full shadow-lg transition-all duration-500 ${notification.type === 'error' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}>
          {notification.type === 'success' && <Icons.Check />}
          <span className="font-medium text-sm">{notification.text}</span>
        </div>
      )}

      <Header auth={auth} onLogin={login} onLogout={logout} />

      <main className="flex-grow pt-28 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Account Validation Rules</h1>
            <p className="mt-2 text-sm text-slate-500 font-medium max-w-2xl">Retrieve, toggle, and deploy Salesforce validation rules directly via the Tooling API.</p>
          </div>

          <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/40 border border-slate-200 overflow-hidden">
            <div className="bg-slate-50/50 border-b border-slate-200 p-5 sm:flex sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <button onClick={fetchRules} disabled={loading || deploying || !auth.token} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-slate-800 hover:bg-slate-900 disabled:opacity-50 transition-all">
                  {loading ? <Icons.Spinner /> : null} {loading ? 'Fetching...' : 'Get Rules'}
                </button>
                {rules.length > 0 && (
                  <div className="flex border border-slate-300 rounded-lg overflow-hidden shadow-sm">
                    <button onClick={() => toggleAll(true)} className="px-4 py-2 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 border-r border-slate-300">Enable All</button>
                    <button onClick={() => toggleAll(false)} className="px-4 py-2 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50">Disable All</button>
                  </div>
                )}
              </div>

              {rules.length > 0 && (
                <button onClick={deployChanges} disabled={deploying || !hasChanges} className={`mt-4 sm:mt-0 inline-flex items-center px-5 py-2 border border-transparent text-sm font-bold rounded-lg shadow-sm transition-all ${hasChanges ? 'bg-amber-500 text-white hover:bg-amber-600' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}>
                  {deploying ? <Icons.Spinner /> : null} {deploying ? 'Deploying...' : 'Deploy Changes'}
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 min-h-[300px]">
              {!auth.token && (
                <div className="flex flex-col items-center justify-center h-[300px] text-center px-6">
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">Authentication Required</h3>
                  <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">Please connect your Salesforce org using the button in the top navigation.</p>
                </div>
              )}
              {auth.token && rules.length === 0 && !loading && (
                <div className="flex flex-col items-center justify-center h-[300px] text-center">
                  <div className="mx-auto h-12 w-12 text-slate-200 mb-4"><Icons.Code /></div>
                  <p className="text-sm text-slate-500 font-medium">Ready to fetch. Click "Get Rules" to pull Account validation rules.</p>
                </div>
              )}
              
              {/* Map over the rules and render the isolated component */}
              {rules.map(rule => (
                <RuleItem key={rule.Id} rule={rule} onToggle={toggleRule} />
              ))}

            </div>
          </div>
        </div>
      </main>
      <Footer/>
    </div>
  );
}