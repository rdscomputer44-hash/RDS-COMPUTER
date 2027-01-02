import { MessageCircle } from 'lucide-react';
import { useBusinessProfile } from '../context/BusinessProfileContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function WhatsAppButton({
  product,
  className = '',
  compact = false,
  label,
  hideIfEmpty = false,
}) {
  const { t } = useLanguage();
  const { businessProfile } = useBusinessProfile();
  const rawNumber =
    businessProfile?.supportWhatsapp ||
    businessProfile?.whatsappNumber ||
    import.meta.env.VITE_WHATSAPP_NUMBER ||
    '';
  const number = String(rawNumber).replace(/\D/g, '');
  const storeName = businessProfile?.businessName || 'RDS COMPUTER';

  const formattedPrice =
    product && Number.isFinite(Number(product.price))
      ? `₹${Number(product.price).toLocaleString('en-IN')}`
      : null;

  const availabilityText = product
    ? product.stockQuantity > 0
      ? `In Stock (${product.stockQuantity} available)`
      : 'Out of Stock'
    : null;

  const message = product
    ? `Hello ${storeName}, I am interested in:\n• Product: ${product.name}\n${formattedPrice ? `• Price: ${formattedPrice}\n` : ''}• Availability: ${availabilityText}\n\nPlease share more details and confirm availability.`
    : `Hello ${storeName}, I would like to enquire about your computers, laptops, and accessories.`;

  const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  const text = label || t('action.whatsapp');

  if (!number) {
    if (hideIfEmpty) return null;
    return (
      <span
        className={`inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-[#18181B] px-4 py-2 text-xs font-medium text-[#B8BCC5] ${className}`}
        title="Configure WhatsApp number in Admin My Profile"
      >
        <MessageCircle size={15} />
        {text}
      </span>
    );
  }

  return (
    <a
      className={`btn-whatsapp-luxury ${compact ? '!px-4 !py-2 !text-xs' : ''} ${className}`}
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={product ? `Enquire about ${product.name} on WhatsApp` : `Contact ${storeName} on WhatsApp`}
    >
      <MessageCircle size={compact ? 14 : 16} />
      <span>{text}</span>
    </a>
  );
}
