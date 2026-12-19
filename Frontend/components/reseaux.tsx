import {
  Facebook,
  Instagram,
  MessageCircle,
  Music2,
  Youtube,
  type LucideProps,
} from "lucide-react";
import type { ParametresSite } from "@/lib/parametres";

type CleReseau = keyof ParametresSite["reseaux"];

export const RESEAUX: { cle: CleReseau; nom: string }[] = [
  { cle: "facebook", nom: "Facebook" },
  { cle: "instagram", nom: "Instagram" },
  { cle: "youtube", nom: "YouTube" },
  { cle: "x", nom: "X" },
  { cle: "tiktok", nom: "TikTok" },
  { cle: "whatsapp", nom: "WhatsApp" },
];

const TRACE_X =
  "M18.9 2h3.4l-7.4 8.5L23.6 22h-6.8l-5.3-7-6.1 7H2l7.9-9.1L1.6 2h7l4.8 6.4L18.9 2Zm-1.2 18h1.9L7.6 3.9H5.6L17.7 20Z";

export function IconeReseau({
  cle,
  ...props
}: { cle: CleReseau } & LucideProps) {
  if (cle === "facebook") return <Facebook {...props} />;
  if (cle === "instagram") return <Instagram {...props} />;
  if (cle === "youtube") return <Youtube {...props} />;
  if (cle === "tiktok") return <Music2 {...props} />;
  if (cle === "whatsapp") return <MessageCircle {...props} />;
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={props.className}>
      <path d={TRACE_X} />
    </svg>
  );
}
