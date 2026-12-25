import { createFileRoute } from '@tanstack/react-router'
import { LegalPage, H, P, UL, Mail, COMPANY, COMPANY_NO, ADDRESS } from '../components/legal'

export const Route = createFileRoute('/privacy')({
  head: () => ({ meta: [{ title: 'Privacy Policy | METANETSOFT' }, { name: 'description', content: 'How METANETSOFT LTD collects, uses and protects your data in Social, Insights and on metanetsoft.com, including TikTok, Meta and Google API data.' }, { property: 'og:title', content: 'Privacy Policy | METANETSOFT' }, { property: 'og:description', content: 'How METANETSOFT LTD collects, uses and protects your data in Social, Insights and on metanetsoft.com, including TikTok, Meta and Google API data.' }] }),
  component: Privacy,
})

function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="22 December 2026">
      <P>{COMPANY} (company no. {COMPANY_NO}, registered in England and Wales, {ADDRESS}) ("we", "us") is responsible for the personal data described here. This policy covers metanetsoft.com, our public tools METANETSOFT Social and METANETSOFT Insights, and the social media services we provide.</P>

      <H>1. METANETSOFT Social and Insights: what we collect</H>
      <UL items={[
        <><b>Your METANETSOFT account:</b> email address, a one-way hash of your password, and when you registered.</>,
        <><b>TikTok connection:</b> when you connect an account on TikTok's page, TikTok gives us an account ID, display name, profile picture, the permissions you approved, and access tokens. We never receive your TikTok password.</>,
        <><b>METANETSOFT Social:</b> the caption, chosen audience, time and processing result of videos you post. The video file passes through our server to TikTok and is not saved.</>,
        <><b>METANETSOFT Insights:</b> your username, bio, profile link, verification status, follower, following, like and video counts, and your public videos with their views, likes, comments and shares. We request this from TikTok when you open the page, show it to you, and do not save it.</>,
        <><b>Security:</b> we briefly use your IP address to limit repeated sign-in and sign-up attempts, and our servers keep standard logs.</>,
      ]} />

      <H>2. How we use it</H>
      <UL items={[
        'To show you which TikTok account is connected and to post a video when you press Post.',
        'To show you the statistics of your own account and videos.',
        'To verify your email address, reset your password, keep the service secure and answer support requests.',
      ]} />
      <P>We use this data to provide the service you asked for (contract) and to keep it secure (legitimate interests). We do not sell it, use it for advertising or profiling, or use it to train AI models.</P>

      <H>3. Who receives it</H>
      <UL items={[
        'TikTok, when you connect an account, post a video or open your statistics.',
        'The providers that host our servers, deliver our website and send our email, who act on our instructions.',
        'Authorities, where the law requires it.',
      ]} />

      <H>4. How long we keep it</H>
      <UL items={[
        'TikTok connection and post history: until you disconnect that account or delete your METANETSOFT account. Both are deleted immediately, and we ask TikTok to revoke the permission.',
        'Your METANETSOFT account: until you delete it on the account page.',
        'Sign-in sessions: 14 days. Email codes: 15 minutes.',
      ]} />

      <H>5. Cookies</H>
      <P>The tools use one essential cookie to keep you signed in. The website also remembers your language and cookie choices.</P>

      <H>6. Social media channels we run</H>
      <P>We also run social media channels for our own brands and for customers who engage us, on Facebook, Instagram, Threads, TikTok and YouTube, using applications including FoxCs2App and METANETSOFT Video and Ads Manager. For these channels we process:</P>
      <UL items={[
        'Account details, access tokens, the content we publish and its status.',
        'Public comments and replies on those channels (username, text, time) and direct messages sent to them, so that we can reply, hide or delete them.',
        'Aggregated insights such as views, reach, likes, shares and follower counts.',
      ]} />
      <P>Comments, messages and insights from these channels are kept for up to 24 months, then deleted. This data is kept separate from METANETSOFT Social and Insights.</P>

      <H>7. Website enquiries</H>
      <P>If you use the contact form, we keep your name, email address and message for up to 24 months to answer you.</P>

      <H>8. Platform data</H>
      <P>Data received through TikTok, Facebook, Instagram, Threads and YouTube APIs is used only for the purposes above and in line with each platform's developer terms. Google user data obtained through YouTube API Services is handled in accordance with the Google API Services User Data Policy; see also the <a className="text-primary underline" href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google Privacy Policy</a>.</P>

      <H>9. Security</H>
      <P>Traffic is encrypted in transit. TikTok tokens are encrypted before they are stored, are never sent to your browser, and can only be reached by authorised staff of {COMPANY}.</P>

      <H>10. Your rights</H>
      <P>Under UK GDPR you can ask for access to, a copy of, correction of or deletion of your personal data, and you can object to processing. You can delete your account yourself; for anything else, follow our <a className="text-primary underline" href="/data-deletion">data deletion</a> page or email <Mail />. You can also complain to the UK Information Commissioner's Office (ico.org.uk). The tools are not intended for people under 18.</P>

      <H>11. Changes and contact</H>
      <P>If we make important changes, we will tell registered users by email. {COMPANY}, {ADDRESS}. Email: <Mail />.</P>
    </LegalPage>
  )
}
