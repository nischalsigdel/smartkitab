import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import { EditorialButton } from '../components/ui/Primitives.tsx';

interface AboutViewProps {
  onNavigateBuy: () => void;
  onNavigateSell: () => void;
}

export function AboutView({ onNavigateBuy, onNavigateSell }: AboutViewProps) {
  const [support, setSupport] = useState({
    phone: '+977-1-5550192',
    email: 'support@smartkitab.com.np',
  });

  useEffect(() => {
    apiFetch<{ supportPhone: string; supportEmail: string }>(
      '/api/settings/public'
    )
      .then((s) =>
        setSupport({ phone: s.supportPhone, email: s.supportEmail })
      )
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-12">
      <div className="space-y-4 border-b border-[#DFD8CC] pb-8">
        <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#1C4532]">
          About Smart Kitab
        </p>
        <h1 className="font-display text-3xl sm:text-5xl text-[#191815] leading-tight text-balance">
          A practical second-hand book marketplace built for readers and
          students in Nepal.
        </h1>
        <p className="text-base text-[#524E48] leading-relaxed max-w-2xl">
          Smart Kitab connects students, independent bookshops, and everyday
          readers so useful books stay in circulation at fair NPR prices.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 text-sm text-[#524E48] leading-relaxed">
        <div className="space-y-3">
          <h2 className="font-display text-2xl text-[#191815]">
            Why Second-Hand Books Matter
          </h2>
          <p>
            University textbooks, competitive exam guides, and literary titles
            are often used for a single term and left idle on shelves. Meanwhile,
            incoming students pay steep retail prices for the exact same
            editions.
          </p>
          <p>
            By standardizing physical condition grades and matching offers by
            ISBN, Smart Kitab makes buying pre-owned books predictable and
            dependable.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-2xl text-[#191815]">
            Three Ways to Sell
          </h2>
          <p>
            Whether you want fast liquidity through Instant Purchase, higher
            returns via Consignment, or peer visibility through Smart Kitab
            Exchange, every submission is reviewed by our acquisition team before
            a quote is confirmed.
          </p>
          <div className="pt-3 flex flex-wrap gap-3">
            <EditorialButton onClick={onNavigateBuy}>
              Browse Books
            </EditorialButton>
            <EditorialButton variant="secondary" onClick={onNavigateSell}>
              Sell Your Books
            </EditorialButton>
          </div>
        </div>
      </div>

      <div className="border border-[#DFD8CC] bg-[#F2EDE4] rounded-sm p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
        <div>
          <p className="font-semibold text-[#191815]">Kathmandu Desk</p>
          <p className="text-[#524E48] mt-1">
            Putalisadak &amp; Patan fulfillment hubs serving Kathmandu Valley
            and nationwide courier routes.
          </p>
        </div>
        <div>
          <p className="font-semibold text-[#191815]">Customer Support</p>
          <p className="font-mono text-[#191815] mt-1">{support.phone}</p>
          <p className="text-[#524E48] mt-0.5">{support.email}</p>
        </div>
        <div>
          <p className="font-semibold text-[#191815]">Payment &amp; Delivery</p>
          <p className="text-[#524E48] mt-1">
            Cash on Delivery (NPR) across Nepal with clear per-store delivery
            estimates.
          </p>
        </div>
      </div>
    </div>
  );
}
