/**
 * Everything brand- or business-specific lives here. Edit this file (and .env.local) to launch;
 * nothing else in the codebase hard-codes these values.
 */

export const site = {
  name: "Oxbridge Coach",
  nameZh: "牛剑申请教练",
  /** Public URL; used for SEO, sitemap and social cards. Override with NEXT_PUBLIC_SITE_URL. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@oxbridgecoach.example",
  /** Legal entity shown in the footer, privacy policy and terms. */
  company: process.env.NEXT_PUBLIC_COMPANY_NAME || "Oxbridge Coach",
  /** Jurisdiction named in the terms. */
  jurisdiction: process.env.NEXT_PUBLIC_JURISDICTION || "England and Wales",
  legalUpdated: "2026-09-29",
  description: {
    en: "Plan, write and prepare your Oxford or Cambridge application. A bilingual roadmap, a statement planner that critiques but never rewrites, and an AI coach that knows your subject.",
    zh: "规划、撰写并准备你的牛津或剑桥申请。双语路线图、只点评不代写的文书规划，以及了解你专业的 AI 教练。",
  },
}

export interface Plan {
  id: string
  name: { en: string; zh: string }
  price: { en: string; zh: string }
  period?: { en: string; zh: string }
  blurb: { en: string; zh: string }
  features: { en: string; zh: string }[]
  cta: { en: string; zh: string }
  /** Internal path, external URL, or "#contact" to open the enquiry form. */
  href: string
  highlighted?: boolean
}

/**
 * Pricing shown on the landing page. There is no payment integration yet: every plan either
 * opens the app or the enquiry form. Change `href` to a checkout link when you add payments.
 */
export const plans: Plan[] = [
  {
    id: "student",
    name: { en: "Student", zh: "学生版" },
    price: { en: "Free", zh: "免费" },
    period: { en: "during beta", zh: "公测期间" },
    blurb: { en: "Everything you need to plan and draft your application.", zh: "规划和撰写申请所需的一切。" },
    features: [
      { en: "Personal roadmap and weekly checklist", zh: "个人路线图和每周清单" },
      { en: "Statement planner and evidence bank", zh: "文书规划和素材库" },
      { en: "Critique-only AI feedback", zh: "只点评不改写的 AI 反馈" },
      { en: "AI coach that knows your profile", zh: "了解你情况的 AI 教练" },
      { en: "English and Chinese interface", zh: "中英文界面" },
    ],
    cta: { en: "Start free", zh: "免费开始" },
    href: "/app",
    highlighted: true,
  },
  {
    id: "schools",
    name: { en: "Schools and counsellors", zh: "学校与升学顾问" },
    price: { en: "Let's talk", zh: "欢迎咨询" },
    blurb: { en: "For international schools and counsellors supporting several Oxbridge applicants.", zh: "适合支持多名牛剑申请人的国际学校和升学顾问。" },
    features: [
      { en: "Onboarding for your students", zh: "为你的学生提供入门指导" },
      { en: "Subject coverage shaped around your cohort", zh: "根据学生情况调整专业覆盖" },
      { en: "Hosting in mainland China on request", zh: "可按需部署在中国大陆" },
      { en: "Direct support", zh: "专属支持" },
    ],
    cta: { en: "Get in touch", zh: "联系我们" },
    href: "#contact",
  },
]
