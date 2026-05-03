export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="md:flex md:items-center md:justify-between">
          
          {/* Footer Links */}
          <div className="flex justify-center md:justify-start space-x-6 md:order-2">
            <a href="#" className="text-sm text-slate-400 hover:text-slate-500 transition-colors">
              Documentation
            </a>
            <a href="#" className="text-sm text-slate-400 hover:text-slate-500 transition-colors">
              Salesforce API
            </a>
            <a href="#" className="text-sm text-slate-400 hover:text-slate-500 transition-colors">
              Support
            </a>
          </div>
          
          {/* Copyright */}
          <div className="mt-8 md:mt-0 md:order-1">
            <p className="text-center text-sm text-slate-400">
              &copy; {new Date().getFullYear()} SFDC Switch. Built for Salesforce Developers.
            </p>
          </div>
          
        </div>
      </div>
    </footer>
  );
}