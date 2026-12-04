import { MessageCircle } from "lucide-react";
import { supportLink } from "@/lib/whatsapp";

export default function WhatsAppFloat() {
  return (
    <a href={supportLink()} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-bordeaux text-smoke border border-taupe/50 grid place-items-center shadow-lg hover:bg-bordeaux-light hover:scale-105 transition-all">
      <MessageCircle size={26} />
    </a>
  );
}
