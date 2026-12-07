import type { Metadata } from "next"

import { PolicyDocument } from "@/components/shared/policy-document"

export const metadata: Metadata = {
  title: "Privacy Policy | VYQORA",
  description:
    "How VYQORA handles account, order, wellness, image, and fitness chat information.",
}

export default function PrivacyPage() {
  return (
    <PolicyDocument
      title="Privacy Policy"
      description="This policy describes the information used by VYQORA's current marketplace and wellness features, where it is shared, and the controls available in your account."
      sections={[
        {
          id: "information",
          title: "Information you provide",
          paragraphs: [
            "Account information includes your name, email address, phone number, account role, and profile picture. Supabase handles sign-in credentials and account sessions. Seller accounts also contain shop names, descriptions, contact information, logos, categories, and product listings.",
            "Consumers may optionally provide a date of birth, gender, height, weight, fitness goal, activity level, food and dietary preferences, and allergies. Wellness features store the workout plans, meal ideas, hydration and meal entries, goals, and chat messages you choose to create.",
            "Shopping features store cart contents, ordered products, quantities, prices, delivery addresses, order notes, and fulfillment status. Support requests and reports contain the subjects and details you submit. The current checkout does not collect payment card details.",
          ],
        },
        {
          id: "use",
          title: "How information is used",
          paragraphs: [
            "We use account information to authenticate you, show the appropriate consumer or seller experience, and maintain your settings. We use marketplace information to show listings, place orders, and support fulfillment. Wellness information is used to display and maintain the records and tools you use.",
            "Support requests, reports, and administrative activity records help the platform team handle questions, moderate listings and accounts, and investigate problems.",
          ],
        },
        {
          id: "visibility",
          title: "What others can see",
          paragraphs: [
            "Shop details, categories, and available product listings are displayed to shoppers. Uploaded profile pictures, shop pictures, and product images use publicly accessible image links. Do not upload confidential documents or private health information as display images.",
            "Sellers can access the items ordered from them and the associated delivery address, order notes, and order date needed for fulfillment. They do not receive another seller's order items through seller order management. Avoid putting unrelated sensitive information in delivery notes.",
            "Your wellness records and chat history are associated with your account. Platform administrators have access to account and marketplace information for platform management, moderation, and support. Role and ownership checks control the information available through the application.",
          ],
        },
        {
          id: "providers",
          title: "Storage and AI providers",
          paragraphs: [
            "VYQORA uses Supabase for authentication, database records, and uploaded images. The hosting service and these providers process the information needed to operate their services under their own terms and privacy practices.",
            "When an external AI provider is configured and a chat request is accepted for processing, your message and recent conversation context may be sent to Google Gemini or OpenAI to generate a response. If one provider fails, another configured provider may be tried. A built-in response is used when an external response is unavailable. Do not include passwords, payment details, or information you do not want shared with an AI provider in chat.",
          ],
        },
        {
          id: "cookies",
          title: "Cookies and browser storage",
          paragraphs: [
            "Authentication cookies keep you signed in and help refresh your session. Browser storage is also used for your theme preference and whether you have already seen the welcome animation. Logging out ends your application session. Blocking essential cookies may prevent sign-in from working.",
          ],
        },
        {
          id: "controls",
          title: "Your choices and deletion",
          paragraphs: [
            "You can change your profile details and optional fitness fields in Account Settings, replace or remove uploaded pictures, and delete supported wellness entries or clear chat history through the relevant features.",
            "Consumers can use Delete Account in Account Settings. After confirmation, VYQORA removes their uploaded images and deletes their sign-in account, profile, cart, orders and order items, wellness records, chat records, and submitted reports. Their orders also disappear from seller history. This action cannot be undone through the application. Sellers can contact Help & Support about account closure.",
            "Operational logs and provider backups may follow separate retention settings and may not be removed immediately by an in-app deletion. Contact support if you need help accessing, correcting, or deleting information beyond the controls available in your account.",
          ],
        },
        {
          id: "security",
          title: "Security",
          paragraphs: [
            "We use authenticated sessions and database and Storage access rules to restrict account data and file changes. Public display images are intentionally readable by URL. No online service can guarantee that every security incident will be prevented. Use a strong password and report suspected unauthorized access through Help & Support.",
          ],
        },
        {
          id: "contact",
          title: "Updates and privacy questions",
          paragraphs: [
            "We may update this policy when features or data practices change. The date above identifies the current version. For privacy questions or assistance, select Help & Support from your profile picture menu and submit a request.",
          ],
        },
      ]}
    />
  )
}
