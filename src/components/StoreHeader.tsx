import { CheckCircle2, MapPin, XCircle } from 'lucide-react';
import type { StoreConfig } from '../types/store';

const KREAMS_LOGO_SRC = '/assets/aistudio/Kreams_logo__1__9bbeb86a.png';

interface StoreHeaderProps {
  profile: StoreConfig;
}

export function StoreHeader({ profile }: StoreHeaderProps) {
  return (
    <>
      {/* Clean Customer Top Bar */}
      <header className="w-full border-b border-[#EADFD4] bg-[#FFFDF9]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#menu"
            className="font-display text-lg font-semibold tracking-tight text-[#3E2723] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F] rounded"
          >
            {profile.name}
          </a>

          <nav
            aria-label="Store navigation"
            className="flex items-center gap-5 sm:gap-7 text-xs sm:text-sm font-medium text-[#6D544C]"
          >
            <a
              href="#menu"
              className="hover:text-[#3E2723] transition-colors whitespace-nowrap shrink-0"
            >
              Menu
            </a>
            <a
              href="#how-to-order"
              className="hover:text-[#3E2723] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#store-info"
              className="hover:text-[#3E2723] transition-colors whitespace-nowrap shrink-0"
            >
              Location
            </a>
          </nav>
        </div>
      </header>

      {/* Business Storefront Header */}
      <section
        aria-label="Business storefront details"
        className="w-full border-b border-[#EADFD4] bg-white"
      >
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                <h1 className="sr-only">{profile.name}</h1>
                <img
                  src={KREAMS_LOGO_SRC}
                  alt={profile.name}
                  className="h-12 w-auto md:h-14 object-contain shrink-0"
                />

                {/* Accessible Open / Closed status badge */}
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                    profile.isOpen
                      ? 'bg-[#166534]/10 text-[#166534]'
                      : 'bg-[#D32F2F]/10 text-[#B71C1C]'
                  }`}
                >
                  {profile.isOpen ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {profile.isOpen
                      ? `Open Now • ${profile.hours}`
                      : `Closed • Opens ${profile.hours}`}
                  </span>
                </span>
              </div>

              <p className="mt-2.5 text-sm font-medium text-[#6D544C] sm:text-[15px]">
                {profile.tagline}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-[13px] text-[#6D544C]">
                <span className="inline-flex items-center gap-1.5 text-[#3E2723]">
                  <MapPin
                    className="h-3.5 w-3.5 text-[#D32F2F] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{profile.address}</span>
                </span>
              </div>
            </div>

            {/* Storefront Ordering Summary */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#EADFD4] pt-4 text-xs text-[#6D544C] md:flex-col md:items-end md:border-t-0 md:pt-0 md:text-right">
              <p className="font-semibold text-[#3E2723]">
                100% Pure Veg Bakery
              </p>
              <p>
                Counter Self-Pickup • Fast Doorstep Delivery • Custom Cakes
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Subtle Direct Ordering Banner */}
      <div className="w-full border-b border-[#EADFD4] bg-[#F7F1E8]">
        <div className="mx-auto flex min-h-[38px] max-w-6xl items-center justify-center px-4 py-2 text-center sm:px-6 lg:px-8">
          <p className="text-xs sm:text-[13px] font-medium text-[#3E2723]">
            <span className="font-semibold text-[#D32F2F]">
              Order Direct &amp; Save
            </span>
            <span>
              {' '}
              — 0% App Markup • Counter Pickup or Fast Doorstep Delivery!
            </span>
          </p>
        </div>
      </div>
    </>
  );
}
