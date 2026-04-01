'use client';

import Link from 'next/link';
import { useHowItWorksModal } from '@/stores/how-it-works';

interface CategoryTabsProps {
  activeCategory?: string; // slug: 'all' | 'companies' | 'sports' | etc.
}

export default function CategoryTabs({ activeCategory = 'all' }: CategoryTabsProps) {
  const openModal = useHowItWorksModal((s) => s.open);

  const tabs = [
    { label: 'Trending', slug: 'trending', href: '/trending', bold: true },
    { label: 'All', slug: 'all', href: '/' },
    { label: 'Sports', slug: 'sports', href: '/category/sports' },
    { label: 'Technology', slug: 'technology', href: '/category/technology' },
    { label: 'Consumer', slug: 'consumer-discretionary', href: '/category/consumer-discretionary' },
    { label: 'Healthcare', slug: 'healthcare', href: '/category/healthcare' },
    { label: 'Financial Services', slug: 'financial-services', href: '/category/financial-services' },
    { label: 'Comms & Energy', slug: 'communication-energy', href: '/category/communication-energy' },
  ];

  return (
    <div className="flex items-center gap-1 border-b border-[#1a1a1a] mb-6">
      <button
        onClick={openModal}
        className="px-4 py-2 text-sm font-semibold text-[#8b949e] hover:text-white transition-colors"
      >
        How it Works
      </button>
      <div className="w-px h-5 bg-[#333333] mx-1" />
      {tabs.map((tab) => (
        <Link
          key={tab.slug}
          href={tab.href}
          className={`px-4 py-2 text-sm transition-colors ${
            tab.bold ? 'font-bold' : 'font-medium'
          } ${
            activeCategory === tab.slug
              ? 'text-white border-b-2 border-[#1a1a1a]'
              : tab.bold
              ? 'text-white hover:text-[#e6edf3]'
              : 'text-[#8b949e] hover:text-white'
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
