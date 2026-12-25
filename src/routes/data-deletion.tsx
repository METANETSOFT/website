import { createFileRoute } from '@tanstack/react-router'
import { LegalPage, H, P, UL, Mail, COMPANY } from '../components/legal'

export const Route = createFileRoute('/data-deletion')({
  head: () => ({ meta: [{ title: 'Data Deletion Instructions | METANETSOFT' }, { name: 'description', content: 'How to delete your METANETSOFT account and the data connected to it, and how to disconnect TikTok, Meta or Google access.' }, { property: 'og:title', content: 'Data Deletion Instructions | METANETSOFT' }, { property: 'og:description', content: 'How to delete your METANETSOFT account and the data connected to it, and how to disconnect TikTok, Meta or Google access.' }] }),
  component: DataDeletion,
})

function DataDeletion() {
  return (
    <LegalPage title="User Data Deletion" updated="22 December 2026">
      <H>METANETSOFT Social and Insights</H>
      <UL items={[
        <>To delete one TikTok connection, open the tool and choose "Disconnect". The connection and its post history are deleted immediately, and we ask TikTok to revoke the permission.</>,
        <>To delete everything, open <a className="text-primary underline" href="/account">your account</a> and choose "Delete my account". This takes effect immediately.</>,
        'Videos you have already posted stay on TikTok until you delete them there.',
      ]} />
      <H>Other data</H>
      <P>You can also ask {COMPANY} to delete any data we hold about you that we received through Facebook, Instagram, Threads, TikTok or YouTube (for example a comment or message you sent to a channel we run).</P>
      <H>How to request deletion</H>
      <UL items={[
        <>Email <Mail /> with the subject "Data deletion request".</>,
        'Include your username on the platform (e.g. your Instagram, Facebook, Threads or TikTok handle) and, if you can, a link to the comment or message.',
        'We confirm receipt within 7 days and complete the deletion within 30 days, then confirm by email.',
      ]} />
      <H>Removing app access</H>
      <P>If you connected an account to one of our apps, you can also remove it yourself:</P>
      <UL items={[
        'Facebook: Settings & privacy > Settings > Apps and websites > select the app > Remove.',
        'Instagram: Settings > Website permissions > Apps and websites > Remove.',
        'Threads: Settings > Account > Website permissions > Remove.',
        'TikTok: Settings and privacy > Security > Manage app permissions > Remove access.',
      ]} />
      <P>Removing access on the platform stops the app from using your account. To also delete what we stored, disconnect it in the tool or email us; we complete email requests within 30 days.</P>
    </LegalPage>
  )
}
