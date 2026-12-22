import { createFileRoute } from '@tanstack/react-router'
import { ProductPage } from '../../components/product-page'

const TITLE = 'METANETSOFT Insights: see how your TikTok videos perform'
const DESC = 'Connect your own TikTok account and compare views, likes, comments and shares of your public videos in one table. Open to every business and creator.'

export const Route = createFileRoute('/insights/')({
  head: () => ({ meta: [{ title: TITLE }, { name: 'description', content: DESC }, { property: 'og:title', content: TITLE }, { property: 'og:description', content: DESC }] }),
  component: () => (
    <ProductPage
      p={{
        name: 'METANETSOFT Insights',
        headline: 'Know which TikTok videos work',
        lead: 'For businesses and creators who want a plain answer instead of scrolling through their profile. Connect your own TikTok account and compare your public videos side by side.',
        appPath: '/insights/app',
        preview: <Preview />,
        steps: [
          ['Create your account', 'Sign up with your email address and confirm the code we send you. Anyone can register.'],
          ['Connect your TikTok', "Sign in on TikTok's own page and approve read-only access. We cannot post or change anything."],
          ['Compare your videos', 'Sort by views, engagement or date, open a video on TikTok, or download the table for a spreadsheet.'],
        ],
        features: [
          ['Your profile at a glance', 'Followers, total likes and number of videos, together with your public profile details.'],
          ['Every public video in one table', 'Views, likes, comments and shares for each video, with its cover and publishing date.'],
          ['Engagement rate', 'Likes, comments and shares divided by views, so small and large videos can be compared fairly.'],
          ['Take it with you', 'Download what you see as a CSV file for a report or spreadsheet.'],
        ],
        permissions: [
          ['Read your profile info', 'To show the name and picture of the account you connected.'],
          ['Read your additional profile information', 'To show your username, bio, profile link and verification status.'],
          ['Read your engagement statistics', 'To show your follower, following, like and video counts.'],
          ['Read your public videos', 'To list your public videos with their views, likes, comments and shares.'],
        ],
        faq: [
          ['Who can use it?', 'Any business or creator with a TikTok account. You register yourself; you do not need to be a METANETSOFT consulting customer.'],
          ['What does it cost?', 'METANETSOFT Insights is free to use.'],
          ['Do you store my statistics?', 'No. They are requested from TikTok when you open the page and are not saved on our servers.'],
          ['Can I look up other accounts?', 'No. You only see accounts you have connected yourself.'],
        ],
      }}
    />
  ),
})

function Preview() {
  const rows: [string, string, string][] = [['Behind the counter', '12.4K', '8.1%'], ['How we roast', '7.9K', '6.4%'], ['Friday opening', '3.2K', '4.0%']]
  return (
    <figure className="border border-outline-variant/50 bg-surface-container p-5" aria-label="Illustration of the video table with sample numbers">
      <table className="w-full text-sm">
        <thead><tr className="text-on-surface-variant text-left"><th className="font-normal pb-3">Video</th><th className="font-normal pb-3 text-right">Views</th><th className="font-normal pb-3 text-right">Engagement</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-outline-variant/40"><td className="py-4">{r[0]}</td><td className="text-right tabular-nums">{r[1]}</td><td className="text-right tabular-nums text-tertiary">{r[2]}</td></tr>
          ))}
        </tbody>
      </table>
      <figcaption className="text-xs text-on-surface-variant mt-4">Illustration with sample numbers</figcaption>
    </figure>
  )
}
