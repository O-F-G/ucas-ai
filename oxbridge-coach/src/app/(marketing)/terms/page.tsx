import type { Metadata } from "next"
import { LegalPage } from "@/components/marketing/legal"
import { site } from "@/config/site"

export const metadata: Metadata = { title: "Terms of service", alternates: { canonical: "/terms" } }

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      titleZh="服务条款"
      summaryZh={[
        "Oxbridge Coach 是帮助你规划和准备牛剑申请的工具，与牛津大学、剑桥大学没有任何官方关系。",
        "我们不保证录取结果。入学笔试、日期和录取要求每年都可能变化，请以大学官方信息为准。",
        "AI 反馈可能出错，仅供参考。你的文书必须由你本人撰写，并对提交内容负责。",
        "请勿滥用服务，例如自动化批量请求或试图绕过使用限制。",
        "公测期间免费提供，服务可能随时调整。",
      ]}
      sections={[
        {
          title: "About the service",
          body: (
            <p>
              {site.name} is a planning and feedback tool for students preparing applications to the University of Oxford and the University of Cambridge. It is
              operated by {site.company}. {site.name} is independent and is not affiliated with, endorsed by, or connected to either university or to UCAS.
            </p>
          ),
        },
        {
          title: "No guarantee of admission",
          body: (
            <p>
              We cannot and do not guarantee any admissions outcome. Admissions tests, deadlines, typical offers and other requirements change and may differ
              from what the service shows. Always confirm details with the official university and UCAS websites before relying on them.
            </p>
          ),
        },
        {
          title: "AI feedback",
          body: (
            <p>
              Feedback and coaching are generated automatically, by AI models or built-in rules, and can be incomplete or wrong. They are guidance, not
              professional advice. The service is designed to critique your writing, not to write it for you. You are responsible for your application and
              for ensuring that your personal statement is your own work, as UCAS and universities require.
            </p>
          ),
        },
        {
          title: "Acceptable use",
          body: (
            <>
              <p>You agree not to:</p>
              <ul>
                <li>use the service for anything unlawful or harmful;</li>
                <li>send automated or bulk requests, or try to get around usage limits;</li>
                <li>attempt to access, disrupt or reverse-engineer our servers or AI integrations;</li>
                <li>submit content that infringes other people’s rights.</li>
              </ul>
              <p>We may limit or suspend access to protect the service and other users.</p>
            </>
          ),
        },
        {
          title: "Your content",
          body: (
            <p>
              You keep all rights to what you write. You give us permission to process it only as needed to provide the service, as described in our{" "}
              <a href="/privacy">privacy policy</a>.
            </p>
          ),
        },
        {
          title: "Availability and changes",
          body: (
            <p>
              The service is provided free of charge during beta, on an “as is” and “as available” basis. We may change, suspend or discontinue features at
              any time. If we introduce paid plans, we will show prices clearly before you are charged.
            </p>
          ),
        },
        {
          title: "Liability",
          body: (
            <p>
              To the extent permitted by law, we are not liable for any indirect or consequential loss, or for any loss arising from reliance on information or
              feedback provided by the service. Nothing in these terms limits liability that cannot be limited by law.
            </p>
          ),
        },
        {
          title: "Governing law",
          body: (
            <p>
              These terms are governed by the laws of {site.jurisdiction}. Questions about these terms can be sent to{" "}
              <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.
            </p>
          ),
        },
      ]}
    />
  )
}
