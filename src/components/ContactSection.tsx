import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Instagram,
  Mail,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { ContactScene } from './three/ContactScene';
import {
  cleanInstagramUrl,
  getInstagramDmUrl,
  sanitizeWhatsappNumber,
} from '../lib/storage';
import type { PortfolioCategory, StudioService, StudioSettings } from '../types/studio';

interface ContactSectionProps {
  services: StudioService[];
  settings: StudioSettings;
  preselectedService: { category: PortfolioCategory; nonce: number } | null;
}

interface FormState {
  name: string;
  email: string;
  service: string;
  description: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  service?: string;
  description?: string;
}

export function ContactSection({
  services,
  settings,
  preselectedService,
}: ContactSectionProps) {
  const [form, setForm] = useState<FormState>({
    name: '',
    email: '',
    service: services[0]?.title ?? 'Photo Editing',
    description: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState<FormState | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!preselectedService) return;
    const match = services.find((s) => s.category === preselectedService.category);
    setSubmitted(null);
    setErrors((prev) => ({ ...prev, service: undefined }));
    setForm((prev) => ({
      ...prev,
      service: match?.title ?? preselectedService.category,
    }));
  }, [preselectedService, services]);

  const cleanWa = sanitizeWhatsappNumber(settings.whatsappNumber);
  const igDmUrl = getInstagramDmUrl(settings.instagramUrl);
  const igProfileUrl = cleanInstagramUrl(settings.instagramUrl);

  const validate = (state: FormState): FormErrors => {
    const next: FormErrors = {};
    if (state.name.trim().length < 2) {
      next.name = 'Please enter your name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!state.service.trim()) {
      next.service = 'Please choose the service you need.';
    }
    if (state.description.trim().length < 12) {
      next.description = 'Please share a brief description of your project (at least 12 characters).';
    }
    return next;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitted({ ...form });
  };

  const buildBriefText = (data: FormState) =>
    `Project Enquiry for ${settings.brandName}\nName: ${data.name}\nEmail: ${data.email}\nService: ${data.service}\n\nProject Details:\n${data.description}`;

  const handleCopyBrief = async () => {
    if (!submitted) return;
    const text = buildBriefText(submitted);
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const whatsappHref = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
        submitted
          ? buildBriefText(submitted)
          : `Hi ${settings.brandName}, I would like to start a creative project.`
      )}`
    : '';

  const mailtoHref = settings.contactEmail.trim()
    ? `mailto:${encodeURIComponent(settings.contactEmail.trim())}?subject=${encodeURIComponent(
        submitted
          ? `Project Enquiry: ${submitted.service}`
          : `Project Enquiry for ${settings.brandName}`
      )}&body=${encodeURIComponent(submitted ? buildBriefText(submitted) : '')}`
    : '';

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative py-24 sm:py-32 px-5 sm:px-8 border-t border-white/10 bg-[#050505] overflow-hidden"
    >
      {/* Ambient 3D glass orbs and gold orbital rings */}
      <ContactScene />

      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left column: editorial invitation + direct social actions */}
          <div className="lg:col-span-5 reveal-up">
            <p className="text-xs tracking-[0.22em] uppercase text-[#C5A46D]">
              Start a Project
            </p>
            <h2
              id="contact-heading"
              className="font-display-serif text-4xl sm:text-5xl font-semibold text-[#F5F5F5] mt-4 leading-[1.06] text-balance"
            >
              Let&apos;s craft something people remember.
            </h2>
            <p className="text-sm sm:text-base text-[#A3A3A8] leading-relaxed mt-5">
              Share your vision, timeline, and creative references. Reach out directly through Instagram DM, WhatsApp, or the project brief form.
            </p>

            <div className="mt-8 flex flex-col gap-3">
              <a
                href={igDmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-between gap-4 px-6 py-4 rounded-sm bg-[#C5A46D] hover:bg-[#D7BE91] text-[#050505] text-xs font-semibold tracking-[0.14em] uppercase transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Instagram className="w-4 h-4" />
                  Message on Instagram DM
                </span>
                <Send className="w-3.5 h-3.5" />
              </a>

              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-between gap-4 px-6 py-4 rounded-sm bg-[#141416] hover:bg-[#1B1B1B] border border-white/15 hover:border-[#C5A46D]/60 text-[#F5F5F5] text-xs font-semibold tracking-[0.14em] uppercase transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <MessageCircle className="w-4 h-4 text-[#C5A46D]" />
                    Chat on WhatsApp
                  </span>
                  <span className="font-tabular text-[11px] text-[#A3A3A8]">
                    {settings.whatsappNumber}
                  </span>
                </a>
              )}

              {cleanWa && (
                <a
                  href={`tel:+${cleanWa}`}
                  className="w-full sm:w-auto inline-flex items-center justify-between gap-4 px-6 py-3.5 rounded-sm bg-[#101012] hover:bg-[#1B1B1B] border border-white/12 hover:border-[#C5A46D]/50 text-[#F5F5F5] text-xs font-semibold tracking-[0.14em] uppercase transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#C5A46D]" />
                    Call Mobile
                  </span>
                  <span className="font-tabular text-[11px] text-[#A3A3A8]">
                    {settings.whatsappNumber}
                  </span>
                </a>
              )}

              {mailtoHref && (
                <a
                  href={mailtoHref}
                  className="w-full sm:w-auto inline-flex items-center justify-between gap-4 px-6 py-3.5 rounded-sm bg-[#101012] border border-white/12 hover:border-[#C5A46D]/45 text-[#F5F5F5]/90 text-xs font-medium tracking-[0.08em] transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Mail className="w-4 h-4 text-[#C5A46D] shrink-0" />
                    <span className="truncate">{settings.contactEmail}</span>
                  </span>
                </a>
              )}
            </div>

            <div className="mt-10 pt-6 border-t border-white/10 text-xs text-[#A3A3A8] space-y-1.5">
              <p>{settings.location}</p>
              {cleanWa && (
                <p>
                  Mobile &amp; WhatsApp:{' '}
                  <a
                    href={`tel:+${cleanWa}`}
                    className="font-tabular text-[#F5F5F5] hover:text-[#C5A46D] transition-colors underline underline-offset-4"
                  >
                    {settings.whatsappNumber}
                  </a>
                </p>
              )}
              <p>
                Official Instagram:{' '}
                <a
                  href={igProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#F5F5F5] hover:text-[#C5A46D] transition-colors underline underline-offset-4"
                >
                  {igProfileUrl}
                </a>
              </p>
            </div>
          </div>

          {/* Right column: validated project enquiry form */}
          <div className="lg:col-span-7 reveal-up">
            <div className="rounded-xl bg-[#101012]/95 border border-white/12 p-6 sm:p-10">
              {submitted ? (
                <div className="py-4">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#C5A46D]/15 border border-[#C5A46D]/50 text-[#C5A46D] mb-5">
                    <Check className="w-5 h-5" />
                  </div>
                  <h3 className="font-display-serif text-3xl font-semibold text-[#F5F5F5]">
                    Brief Ready to Send
                  </h3>
                  <p className="text-sm text-[#A3A3A8] leading-relaxed mt-3 max-w-lg">
                    Your project brief is ready below. Copy it or open Instagram DM to send it directly to {settings.brandName}.
                  </p>

                  <div className="mt-6 rounded-lg bg-[#050505] border border-white/10 p-5 text-sm text-[#F5F5F5]/90 space-y-2">
                    <p>
                      <span className="text-[#A3A3A8]">Name:</span> {submitted.name}
                    </p>
                    <p>
                      <span className="text-[#A3A3A8]">Email:</span> {submitted.email}
                    </p>
                    <p>
                      <span className="text-[#A3A3A8]">Service:</span>{' '}
                      <span className="text-[#C5A46D]">{submitted.service}</span>
                    </p>
                    <p className="pt-2 border-t border-white/10 text-[#A3A3A8] whitespace-pre-wrap">
                      {submitted.description}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase bg-[#C5A46D] hover:bg-[#D7BE91] text-[#050505] rounded-sm transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Send on WhatsApp
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={handleCopyBrief}
                      className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase border border-white/20 hover:border-[#C5A46D] text-[#F5F5F5] rounded-sm transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copied Brief
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copy Brief
                        </>
                      )}
                    </button>

                    <a
                      href={igDmUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase border border-white/20 hover:border-[#C5A46D] text-[#F5F5F5] rounded-sm transition-colors"
                    >
                      <Instagram className="w-4 h-4" />
                      Open Instagram DM
                    </a>

                    {mailtoHref && (
                      <a
                        href={mailtoHref}
                        className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase border border-white/20 hover:border-[#C5A46D] text-[#F5F5F5] rounded-sm transition-colors"
                      >
                        <Mail className="w-4 h-4" />
                        Open Email App
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(null);
                        setForm({
                          name: '',
                          email: '',
                          service: services[0]?.title ?? 'Photo Editing',
                          description: '',
                        });
                      }}
                      className="px-4 py-3 text-xs tracking-[0.12em] uppercase text-[#A3A3A8] hover:text-[#F5F5F5] transition-colors cursor-pointer"
                    >
                      New Enquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs tracking-[0.14em] uppercase text-[#F5F5F5]/85 mb-2"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={form.name}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, name: e.target.value }));
                          if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        placeholder="Your name"
                        className="w-full px-4 py-3 bg-[#050505] border border-white/15 focus:border-[#C5A46D] rounded-sm text-sm text-[#F5F5F5] placeholder:text-[#A3A3A8]/50 outline-none transition-colors"
                        aria-invalid={Boolean(errors.name)}
                      />
                      {errors.name && (
                        <p className="text-xs text-[#E5989B] mt-1.5">{errors.name}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs tracking-[0.14em] uppercase text-[#F5F5F5]/85 mb-2"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, email: e.target.value }));
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="you@example.com"
                        className="w-full px-4 py-3 bg-[#050505] border border-white/15 focus:border-[#C5A46D] rounded-sm text-sm text-[#F5F5F5] placeholder:text-[#A3A3A8]/50 outline-none transition-colors"
                        aria-invalid={Boolean(errors.email)}
                      />
                      {errors.email && (
                        <p className="text-xs text-[#E5989B] mt-1.5">{errors.email}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-service"
                      className="block text-xs tracking-[0.14em] uppercase text-[#F5F5F5]/85 mb-2"
                    >
                      Required Service
                    </label>
                    <select
                      id="contact-service"
                      value={form.service}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, service: e.target.value }))
                      }
                      className="w-full px-4 py-3 bg-[#050505] border border-white/15 focus:border-[#C5A46D] rounded-sm text-sm text-[#F5F5F5] outline-none transition-colors"
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.title} className="bg-[#101010]">
                          {s.title}
                        </option>
                      ))}
                      <option value="Custom Creative Direction" className="bg-[#101010]">
                        Custom Creative Direction
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-description"
                      className="block text-xs tracking-[0.14em] uppercase text-[#F5F5F5]/85 mb-2"
                    >
                      Project Description
                    </label>
                    <textarea
                      id="contact-description"
                      rows={5}
                      value={form.description}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, description: e.target.value }));
                        if (errors.description) {
                          setErrors((prev) => ({ ...prev, description: undefined }));
                        }
                      }}
                      placeholder="Tell us about your footage, photos, desired style, deadline, or reference links..."
                      className="w-full px-4 py-3 bg-[#050505] border border-white/15 focus:border-[#C5A46D] rounded-sm text-sm text-[#F5F5F5] placeholder:text-[#A3A3A8]/50 outline-none transition-colors resize-y"
                      aria-invalid={Boolean(errors.description)}
                    />
                    {errors.description && (
                      <p className="text-xs text-[#E5989B] mt-1.5">{errors.description}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 text-xs font-semibold tracking-[0.16em] uppercase bg-[#C5A46D] hover:bg-[#D7BE91] text-[#050505] rounded-sm transition-colors cursor-pointer"
                  >
                    Prepare Project Brief
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
