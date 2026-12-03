import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './Navbar';
import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="bg-[#F6F4FF] border-t border-[#ECEAF5] pt-14 pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-[#E5E2F3]">
          <div>
            <BrandLogo />
            <p className="mt-4 text-xs leading-relaxed text-[#6B7280] max-w-xs">
              {t('footer_tagline')}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-bold text-[#047857]">
              🇮🇳 कचरे से कंचन · एक कदम स्वच्छता की ओर
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-[#111827] mb-3">Explore</h4>
            <ul className="space-y-2 text-xs text-[#6B7280]">
              <li><Link to="/how-it-works" className="hover:text-[#6C47FF]">How It Works</Link></li>
              <li><Link to="/materials" className="hover:text-[#6C47FF]">Scrap Prices</Link></li>
              <li><Link to="/find-recyclers" className="hover:text-[#6C47FF]">Find Recyclers</Link></li>
              <li><Link to="/eco-impact" className="hover:text-[#6C47FF]">Impact &amp; Rewards</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-[#111827] mb-3">Resources</h4>
            <ul className="space-y-2 text-xs text-[#6B7280]">
              <li><Link to="/safety" className="hover:text-[#6C47FF]">Safety &amp; Education</Link></li>
              <li><Link to="/safety#ewaste-rules" className="hover:text-[#6C47FF]">CPCB E-Waste Rules (2022–2024)</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#6C47FF]">About the project</Link></li>
              <li><Link to="/how-it-works#faq" className="hover:text-[#6C47FF]">FAQs</Link></li>
              <li><Link to="/safety" className="hover:text-[#6C47FF]">Accessibility</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold text-[#111827] mb-3">Your workspace</h4>
            <ul className="space-y-2 text-xs text-[#6B7280]">
              <li><Link to="/auth?mode=register&role=collector" className="hover:text-[#6C47FF]">Collector</Link></li>
              <li><Link to="/auth?mode=register&role=recycler" className="hover:text-[#6C47FF]">Recycler</Link></li>
              <li><Link to="/auth?mode=login" className="hover:text-[#6C47FF]">Sign In</Link></li>
              <li><Link to="/auth?mode=register" className="hover:text-[#6C47FF]">Get Started</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#9CA3AF]">
          <p>© 2026 Kabadiwala Connect. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Privacy</span>
            <span>·</span>
            <span>Terms</span>
            <span>·</span>
            <span>Demo data policy</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
