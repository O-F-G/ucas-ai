"use client"

import { PageHeader, RequireProfile } from "@/components/require-profile"
import { EvidenceBank } from "@/components/statement/evidence-bank"
import { FeedbackPanel } from "@/components/statement/feedback-panel"
import { StatementEditor } from "@/components/statement/statement-editor"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useLang } from "@/lib/i18n"
import { stores, useStore } from "@/lib/storage"

export default function StatementPage() {
  const { t } = useLang()
  return (
    <RequireProfile>
      {(profile) => (
        <div>
          <PageHeader title={t("statementTitle")} intro={t("statementIntro")} />
          <Tabs defaultValue="write">
            <TabsList className="mb-4">
              <TabsTrigger value="write">{t("tabWrite")}</TabsTrigger>
              <TabsTrigger value="evidence">
                {t("tabEvidence")} <EvidenceCount />
              </TabsTrigger>
              <TabsTrigger value="feedback">{t("tabFeedback")}</TabsTrigger>
            </TabsList>
            <TabsContent value="write">
              <StatementEditor />
            </TabsContent>
            <TabsContent value="evidence">
              <EvidenceBank />
            </TabsContent>
            <TabsContent value="feedback">
              <FeedbackPanel profile={profile} />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </RequireProfile>
  )
}

function EvidenceCount() {
  const [evidence] = useStore(stores.evidence)
  if (!evidence.length) return null
  return <span className="rounded-full bg-muted-foreground/15 px-1.5 text-[0.65rem] tabular-nums">{evidence.length}</span>
}
