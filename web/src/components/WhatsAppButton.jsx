import { MessageCircle } from 'lucide-react';

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '919999999999'; // Placeholder until confirmed
const DEFAULT_MSG = encodeURIComponent(
  'Hi Eazzio Training, I have a question about upcoming workshops.'
);

export default function WhatsAppButton() {
  return (
    <a
      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${DEFAULT_MSG}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      style={{
        position: 'fixed',
        right: '20px',
        bottom: '20px',
        zIndex: 50,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        background: '#16a34a',
        color: '#ffffff',
        padding: '12px 18px',
        borderRadius: '999px',
        fontWeight: 600,
        fontSize: '0.92rem',
        textDecoration: 'none',
        boxShadow: '0 8px 24px rgba(22, 163, 74, 0.35)',
      }}
    >
      <MessageCircle size={18} />
      WhatsApp
    </a>
  );
}
