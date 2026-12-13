import { Phone } from 'lucide-react';

interface BulkOrderNoticeProps {
  primaryWhatsApp?: string;
  secondaryWhatsApp?: string;
  compact?: boolean;
  highlighted?: boolean;
}

function formatIndianPhone(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (clean.length === 12 && clean.startsWith('91')) {
    return `+91 ${clean.slice(2, 7)} ${clean.slice(7)}`;
  }
  return `+${clean}`;
}

export function BulkOrderNotice({
  primaryWhatsApp = '919990990963',
  secondaryWhatsApp = '919811050434',
  compact = false,
  highlighted = false,
}: BulkOrderNoticeProps) {
  const primaryDigits = primaryWhatsApp.replace(/\D/g, '');
  const secondaryDigits = secondaryWhatsApp.replace(/\D/g, '');
  const primaryDisplay = formatIndianPhone(primaryDigits);
  const secondaryDisplay = formatIndianPhone(secondaryDigits);

  return (
    <div
      role="status"
      className={`rounded-xl border transition-colors ${
        highlighted
          ? 'border-[#D32F2F]/30 bg-[#FFF5E8]'
          : 'border-[#EADFD4] bg-[#FFFDF9]'
      } ${compact ? 'mt-3 px-3 py-2.5 text-[11px]' : 'mt-3 px-3.5 py-3 text-xs'} leading-relaxed text-[#3E2723]`}
    >
      <div className="flex items-start gap-2">
        <Phone
          className="mt-0.5 h-3.5 w-3.5 text-[#D32F2F] shrink-0"
          aria-hidden="true"
        />
        <p className="min-w-0">
          Need more than 2 cakes or 40+ snacks? For bulk &amp; party orders,
          please contact the owners directly:{' '}
          <a
            href={`tel:+${primaryDigits}`}
            className="font-semibold text-[#D32F2F] underline decoration-[#D32F2F]/40 underline-offset-2 hover:text-[#B71C1C] whitespace-nowrap"
          >
            {primaryDisplay}
          </a>{' '}
          /{' '}
          <a
            href={`tel:+${secondaryDigits}`}
            className="font-semibold text-[#D32F2F] underline decoration-[#D32F2F]/40 underline-offset-2 hover:text-[#B71C1C] whitespace-nowrap"
          >
            {secondaryDisplay}
          </a>
        </p>
      </div>
    </div>
  );
}
