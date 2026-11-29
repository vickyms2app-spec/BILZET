import LegalPageLayout from "../components/common/LegalPageLayout";
import { Mail, Phone, MapPin, Clock } from "lucide-react";

export default function ContactUs() {
  return (
    <LegalPageLayout title="Contact Us">
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#18181B]">Get in Touch</h2>
        <p>
          Have questions about BILZET subscriptions, billing features, GST exports, or account support?
          Our team is here to help you.
        </p>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[#FAFAFA] space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#18181B] uppercase tracking-wider">
            <Mail size={14} />
            <span>Email Support</span>
          </div>
          <p className="text-sm font-semibold text-[#18181B]">contact@bilzet.com</p>
          <p className="text-xs text-[#A1A1AA]">For billing, refunds, and technical assistance</p>
        </div>

        <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[#FAFAFA] space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#18181B] uppercase tracking-wider">
            <Phone size={14} />
            <span>Phone / WhatsApp</span>
          </div>
          <p className="text-sm font-semibold text-[#18181B]">+91 88254 54486</p>
          <p className="text-xs text-[#A1A1AA]">Monday – Saturday, 9:30 AM – 6:30 PM IST</p>
        </div>

        <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[#FAFAFA] space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#18181B] uppercase tracking-wider">
            <MapPin size={14} />
            <span>Registered Business</span>
          </div>
          <p className="text-sm font-semibold text-[#18181B]">Garden Greens Private Limited</p>
          <p className="text-xs text-[#A1A1AA]">Tamil Nadu, India</p>
        </div>

        <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[#FAFAFA] space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#18181B] uppercase tracking-wider">
            <Clock size={14} />
            <span>Response Time</span>
          </div>
          <p className="text-sm font-semibold text-[#18181B]">Within 24 Business Hours</p>
          <p className="text-xs text-[#A1A1AA]">Priority response for Pro &amp; Premium plans</p>
        </div>
      </section>
    </LegalPageLayout>
  );
}
