import { createFileRoute } from '@tanstack/react-router'
import { LegalPage, H, P, UL, Mail, COMPANY, COMPANY_NO, ADDRESS } from '../components/legal'

export const Route = createFileRoute('/terms')({
  head: () => ({ meta: [{ title: 'Terms of Service | METANETSOFT' }, { name: 'description', content: 'The terms that apply when you use METANETSOFT Social, METANETSOFT Insights and metanetsoft.com, provided by METANETSOFT LTD.' }, { property: 'og:title', content: 'Terms of Service | METANETSOFT' }, { property: 'og:description', content: 'The terms that apply when you use METANETSOFT Social, METANETSOFT Insights and metanetsoft.com, provided by METANETSOFT LTD.' }] }),
  component: Terms,
})

const A = ({ href, children }: { href: string; children: string }) => <a className="text-primary underline" href={href} target="_blank" rel="noreferrer">{children}</a>

function Terms() {
  return (
    <LegalPage title="Terms of Service" updated="22 December 2026">
      <P>These terms are an agreement between you and {COMPANY} (company no. {COMPANY_NO}, registered in England and Wales). They cover metanetsoft.com and our two public online tools, METANETSOFT Social and METANETSOFT Insights (the "tools"). By creating an account you accept them.</P>

      <H>1. The tools</H>
      <UL items={[
        'METANETSOFT Social lets you upload a video and post it, or send it as a draft, to a TikTok account you have connected.',
        'METANETSOFT Insights shows the profile, statistics and public videos of a TikTok account you have connected.',
        'Both are open to any business or creator and are currently free to use. If we ever introduce paid features, we will tell you first and you will not be charged without agreeing.',
      ]} />

      <H>2. Your account</H>
      <UL items={[
        'You must be at least 18, or the age of majority where you live, and give a working email address.',
        'Keep your password private and tell us if you think someone else has used your account.',
        'You can delete your account at any time on the account page.',
      ]} />

      <H>3. Connecting TikTok</H>
      <UL items={[
        'Only connect TikTok accounts that you own or are authorised to control.',
        "You connect an account on TikTok's own sign-in page. We never receive your TikTok password.",
        "You can disconnect an account in the tool or in TikTok's settings at any time.",
        <>Your use of TikTok remains subject to TikTok's <A href="https://www.tiktok.com/legal/terms-of-service">Terms of Service</A>, <A href="https://www.tiktok.com/community-guidelines">Community Guidelines</A> and <A href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en">Music Usage Confirmation</A>.</>,
      ]} />

      <H>4. Your content</H>
      <P>You keep all rights in your videos and captions. You give us permission only to process them as needed to send them to TikTok when you press Post. You are responsible for having the rights to everything you post, including music, and for disclosing promotional content correctly.</P>

      <H>5. What is not allowed</H>
      <UL items={[
        "Posting content that is unlawful, misleading, or breaks another person's rights or TikTok's rules.",
        'Spam, automated mass posting, or re-uploading content you have no right to use.',
        'Trying to access accounts or data that are not yours, or to disrupt or bypass the limits of the tools.',
      ]} />
      <P>We may suspend an account that breaks these rules.</P>

      <H>6. Availability</H>
      <P>The tools depend on TikTok's services, which may change, limit or refuse requests. We work to keep the tools available but do not promise uninterrupted service. We may change or end a tool; where we can, we will give you notice by email.</P>

      <H>7. Liability</H>
      <P>The website and tools are provided "as is". To the extent the law permits, we are not liable for indirect losses or for decisions TikTok makes about your account or content. Nothing in these terms limits liability that cannot be limited by law, or your rights as a consumer.</P>

      <H>8. Social media services for customers</H>
      <P>Separately from the tools, we run social media channels for our own brands and for customers who engage us under a separate agreement, using applications including FoxCs2App and METANETSOFT Video and Ads Manager. Only our authorised staff use those applications, and the platform terms of Meta, TikTok and Google/YouTube apply.</P>

      <H>9. Independence</H>
      <P>METANETSOFT is an independent company. It is not owned, sponsored or endorsed by TikTok, Meta or Google.</P>

      <H>10. Privacy, changes and law</H>
      <P>Our <a className="text-primary underline" href="/privacy">Privacy Policy</a> explains how we handle personal data. If we make important changes to these terms, we will tell registered users by email before they take effect. These terms are governed by the laws of England and Wales.</P>

      <H>11. Contact</H>
      <P>{COMPANY}, {ADDRESS}. Email: <Mail />.</P>
    </LegalPage>
  )
}
