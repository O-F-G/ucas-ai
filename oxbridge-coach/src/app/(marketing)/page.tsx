import { Hero } from "@/components/marketing/hero"
import { ChinaReady, Contact, Faq, Features, FinalCta, HowItWorks, Pricing, Principles, Subjects } from "@/components/marketing/sections"

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Principles />
      <Features />
      <ChinaReady />
      <Subjects />
      <HowItWorks />
      <Pricing />
      <Faq />
      <Contact />
      <FinalCta />
    </>
  )
}
