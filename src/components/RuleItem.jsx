export default function RuleItem({ rule, onToggle }) {
  return (
    <div className={`p-5 flex items-center justify-between transition-colors ${rule.isModified ? 'bg-amber-50/30' : 'hover:bg-slate-50'}`}>
      <div className="pr-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          {rule.ValidationName}
          {rule.isModified && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800">Unsaved Change</span>}
        </h3>
        <p className="mt-1 text-xs text-slate-500 font-mono">ID: {rule.Id}</p>
      </div>
      
      <div className="flex items-center gap-4">
        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
          rule.stagedActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
        }`}>
          {rule.stagedActive ? 'Active' : 'Inactive'}
        </span>
        
        <button 
          onClick={() => onToggle(rule.Id)} 
          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 ${
            rule.stagedActive ? 'bg-indigo-600' : 'bg-slate-200'
          }`}
        >
          <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            rule.stagedActive ? 'translate-x-5' : 'translate-x-0'
          }`} />
        </button>
      </div>
    </div>
  );
}