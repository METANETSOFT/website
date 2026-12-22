import { createFileRoute } from '@tanstack/react-router'
import { ProductPage } from '../../components/product-page'

const TITLE = 'METANETSOFT Social: post videos to your TikTok account'
const DESC = 'Upload a video, choose who can see it and post it to your own TikTok account from any browser. Open to every business and creator.'

export const Route = createFileRoute('/social/')({
  head: () => ({ meta: [{ title: TITLE }, { name: 'description', content: DESC }, { property: 'og:title', content: TITLE }, { property: 'og:description', content: DESC }] }),
  component: () => (
    <ProductPage
      p={{
        name: 'METANETSOFT Social',
        headline: 'Post to TikTok from your desk',
        lead: 'For shops, studios, local businesses and creators who edit on a computer. Connect your own TikTok account, upload the finished video and publish it with the settings you choose.',
        appPath: '/social/app',
        preview: <Preview />,
        steps: [
          ['Create your account', 'Sign up with your email address and confirm the code we send you. Anyone can register.'],
          ['Connect your TikTok', "Sign in on TikTok's own page and approve the permissions. You can connect more than one account you own."],
          ['Upload and post', 'Preview the video, write the caption, choose the audience and press Post. You then see when TikTok has finished processing it.'],
        ],
        features: [
          ['See where you are posting', 'The name and picture of the connected TikTok account stay on screen while you prepare the post.'],
          ['Choose the audience every time', 'The options come from your own account settings. Nothing is selected for you.'],
          ['Control comments, Duets and Stitches', 'All three are off until you switch them on. Options you disabled in TikTok stay disabled here.'],
          ['Or finish on your phone', 'Send the video to your TikTok inbox as a draft, then add music or effects in the TikTok app before posting.'],
          ['Disclose promotional content', 'Mark a video as your own brand or as a paid partnership, so TikTok shows the right label.'],
          ['Follow each post', 'Your recent posts show whether TikTok is still processing them, has published them or could not, and why.'],
          ['Your video stays yours', 'We pass the file to TikTok and do not keep a copy. We never add a watermark or logo.'],
        ],
        permissions: [
          ['Read your profile info', 'To show the name and picture of the account you connected.'],
          ['Post content to TikTok', 'To publish a video only when you press Post. We never post on our own.'],
          ['Upload a draft to TikTok', 'To send a video to your TikTok inbox when you choose to finish it in the TikTok app.'],
        ],
        faq: [
          ['Who can use it?', 'Any business or creator with a TikTok account. You register yourself; you do not need to be a METANETSOFT consulting customer.'],
          ['What does it cost?', 'METANETSOFT Social is free to use.'],
          ['Which videos can I upload?', 'MP4 or MOV files of up to 64 MB. The longest duration depends on your TikTok account and is shown in the tool.'],
          ['Can I post to an account I do not own?', "No. Each TikTok account has to be connected by the person who controls it, on TikTok's own sign-in page."],
        ],
      }}
    />
  ),
})

function Preview() {
  return (
    <figure className="border border-outline-variant/50 bg-surface-container p-5" aria-label="Illustration of the posting screen">
      <div className="grid grid-cols-[110px_1fr] gap-5">
        <div className="aspect-[9/16] bg-gradient-to-b from-[#22555a] to-[#0b1a1c] flex items-end p-2 text-xs">0:24</div>
        <div className="space-y-4 text-sm">
          <div><p className="text-on-surface-variant">Posting to</p><p className="font-semibold">Your TikTok account</p></div>
          <div><p className="text-on-surface-variant">Caption</p><p>New autumn menu, from Friday #cafe</p></div>
          <div><p className="text-on-surface-variant mb-1">Who can view this video</p><p className="border border-outline-variant px-3 py-2">Choose an audience</p></div>
          <p className="bg-tertiary text-black font-bold px-3 py-2 text-center">Post to TikTok</p>
        </div>
      </div>
      <figcaption className="text-xs text-on-surface-variant mt-4">Illustration of the posting screen</figcaption>
    </figure>
  )
}
