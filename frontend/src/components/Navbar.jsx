import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { to: "/#cara-kerja", label: "Cara Kerja" },
    { to: "/#peluang-aktif", label: "Peluang Aktif" },
    { to: "/#ulasan", label: "Ulasan" },
  ];

  useEffect(() => {
    if (location.hash) {
      const element = document.querySelector(location.hash);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 100);
      }
    }
  }, [location]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-100 bg-white/90 backdrop-blur-md font-sans transition-all">
      <div className="container mx-auto px-6 lg:px-12 h-24 flex items-center justify-between">
        
        {/* Logo Berupa Gambar PNG */}
        <Link to="/" className="flex items-center group py-2">
        <img 
          src="/propshare-logo.png" 
          alt="PropShare Logo" 
          className="h-16 md:h-20 w-auto object-contain group-hover:scale-105 transition-transform duration-300"
        />
      </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map(({ to, label }) => {
            const isActive = 
              (to.includes("#") && location.hash === to.replace("/", "")) || 
              (!to.includes("#") && location.pathname === to);

            return (
              <Link
                key={to}
                to={to}
                className={`text-sm font-semibold transition-colors ${
                  isActive
                    ? "text-[#EC5B13]"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Auth Buttons */}
        <div className="hidden md:flex items-center gap-4">
          <Link 
            to="/signin" 
            className="text-sm font-bold px-4 py-2 text-slate-600 hover:text-slate-900 transition-colors"
          >
            Masuk
          </Link>
          <Link 
            to="/signup" 
            className="bg-[#EC5B13] text-white text-sm font-bold px-7 py-3 rounded-xl hover:bg-orange-600 transition-colors shadow-sm hover:shadow-md"
          >
            Daftar Sekarang
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <button
          className="md:hidden text-slate-700 hover:text-[#EC5B13] transition-colors"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <span className="material-symbols-outlined text-3xl">
            {menuOpen ? "close" : "menu"}
          </span>
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-6 py-6 space-y-4 shadow-xl absolute w-full left-0">
          {navLinks.map(({ to, label }) => {
            const isActive = 
              (to.includes("#") && location.hash === to.replace("/", "")) || 
              (!to.includes("#") && location.pathname === to);

            return (
              <Link
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className={`block text-base font-semibold py-2 transition-colors ${
                  isActive ? "text-[#EC5B13]" : "text-slate-600 hover:text-[#EC5B13]"
                }`}
              >
                {label}
              </Link>
            );
          })}
          
          <div className="pt-6 mt-4 flex flex-col gap-3 border-t border-slate-100">
            <Link 
              to="/signin" 
              onClick={() => setMenuOpen(false)}
              className="text-sm font-bold px-4 py-3 border border-slate-200 rounded-xl w-full text-center text-slate-700 hover:bg-slate-50 hover:text-[#EC5B13] transition-colors"
            >
              Masuk
            </Link>
            <Link 
              to="/signup" 
              onClick={() => setMenuOpen(false)}
              className="bg-[#EC5B13] text-white text-sm font-bold px-6 py-3 rounded-xl w-full text-center hover:bg-orange-600 transition-colors shadow-sm"
            >
              Daftar Sekarang
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}