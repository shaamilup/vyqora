import type { Metadata } from "next"

import { PolicyDocument } from "@/components/shared/policy-document"

export const metadata: Metadata = {
  title: "Terms of Service | VYQORA",
  description:
    "Terms for using VYQORA's marketplace, seller tools, and wellness features.",
}

export default function TermsPage() {
  return (
    <PolicyDocument
      title="Terms of Service"
      description="These terms explain the responsibilities of consumers and sellers using VYQORA's fitness marketplace and wellness tools."
      sections={[
        {
          id: "using-vyqora",
          title: "Using VYQORA",
          paragraphs: [
            "VYQORA connects consumers with seller shops and provides tools for workout planning, meals, hydration, goals, and fitness chat. By using the service, you agree to use it lawfully and follow these terms.",
            "Only create an account if you are legally able to use the service and enter into the transactions you make. If you use VYQORA for a business, you must be authorized to act for that business.",
          ],
        },
        {
          id: "accounts",
          title: "Your account",
          paragraphs: [
            "Provide accurate account and contact information, keep your password private, and use only accounts you are authorized to access. You are responsible for activity you authorize through your account. Report suspected unauthorized access through Help & Support in your avatar menu.",
            "Consumers can update their personal and fitness information in Account Settings. Sellers must keep their shop details, listings, stock, and fulfillment information accurate.",
          ],
        },
        {
          id: "orders",
          title: "Shopping and selling",
          paragraphs: [
            "Review the product description, seller, price, quantity, and delivery address before placing an order. Sellers are responsible for their listings, the products they offer, and the fulfillment updates they provide. Do not list products you are not authorized to sell or make misleading product claims.",
            "Order confirmation records your order in VYQORA; it does not guarantee a delivery date or mean that payment has been collected. The current checkout records delivery details and does not ask for payment card information. Ask the seller or platform support about payment, delivery, cancellation, return, or refund arrangements before relying on them. Nothing in these terms limits consumer rights that apply by law.",
          ],
        },
        {
          id: "wellness",
          title: "Fitness and AI features",
          paragraphs: [
            "Wellness tools and AI responses provide general information. They do not provide medical diagnosis, treatment, or a personalized clinical assessment. AI responses can be incomplete or incorrect. Consider your circumstances and seek qualified professional guidance when deciding whether an exercise, meal, or other activity is suitable for you.",
            "Avoid sharing information in chat that you do not want processed by an external AI provider. The Privacy Policy explains how chat content is handled.",
          ],
        },
        {
          id: "acceptable-use",
          title: "Acceptable use and content",
          paragraphs: [
            "Do not use VYQORA for fraud, harassment, unlawful sales, infringement, unauthorized data collection, or attempts to bypass account or security controls. Do not upload content that you lack permission to use. Profile pictures, shop pictures, and product images are intended for display and are accessible through their image links.",
            "You retain rights you hold in your content. You permit VYQORA and its service providers to store, process, and display that content as needed to provide the features you use, including sharing order information with the relevant sellers.",
          ],
        },
        {
          id: "account-access",
          title: "Account access and deletion",
          paragraphs: [
            "Administrators may moderate listings and restrict accounts to address misuse, safety issues, or violations of these terms. Features can be temporarily unavailable because of maintenance, technical problems, or provider interruptions.",
            "Consumers can permanently delete their account in Account Settings. This also removes their associated order history, including the order records visible to sellers, and their other account data as described in the Privacy Policy. Sellers should contact platform support for account closure assistance.",
          ],
        },
        {
          id: "support",
          title: "Changes and support",
          paragraphs: [
            "We may update these terms as the service changes. The date at the top identifies this version. Check this page when using new features or placing an order.",
            "For account, order, or service questions, select Help & Support from your profile picture menu. You can also report a product from its detail page.",
          ],
        },
      ]}
    />
  )
}
