import { Card, CardContent } from '../../components/ui/Card'

export default function SellerTermsPage() {
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-4">
      <div>
        <div className="text-2xl font-semibold">Terms & Conditions (Sellers)</div>
        <div className="mt-1 text-sm text-white/60">
          Last updated: {new Date().toISOString().slice(0, 10)} • GrowGreen (India)
        </div>
      </div>

      <Card>
        <CardContent className="prose prose-invert max-w-none pt-5 prose-headings:font-semibold prose-a:text-neon-cyan">
          <p>
            These Seller Terms (“Seller Terms”) govern your application to and participation as a seller on GrowGreen (“Platform”).
            By submitting a seller request, listing products, or fulfilling orders, you agree to these Seller Terms and the Buyer
            Terms (to the extent relevant).
          </p>

          <h3>1) Seller Onboarding & Approval</h3>
          <ul>
            <li>Seller accounts require admin approval. Until approved, your products will not be visible in the catalog.</li>
            <li>You must provide accurate business/store details, pickup address, and contact information.</li>
            <li>We may request additional verification (KYC, licenses, GST details) for compliance and trust.</li>
          </ul>

          <h3>2) Compliance & Regulated Goods (India)</h3>
          <ul>
            <li>
              You must comply with all applicable Indian laws and regulations, including (where applicable) rules relating to
              seeds, fertilizers, pesticides, bio-stimulants, plant quarantine, labeling, and legal metrology.
            </li>
            <li>
              If your products require any license/registration (e.g., sale of regulated agricultural inputs), you must obtain
              and maintain them and provide proof upon request.
            </li>
            <li>You are responsible for product safety, quality, authenticity, and legal sale.</li>
          </ul>

          <h3>3) Product Listings & Content Standards</h3>
          <ul>
            <li>All listings must be accurate, not misleading, and match the actual item shipped.</li>
            <li>Use clear images and complete descriptions (specs, quantity, usage instructions, warnings where needed).</li>
            <li>Do not infringe third-party IP (brands, images, descriptions) or list counterfeit goods.</li>
          </ul>

          <h3>4) Pricing, Stock & Availability</h3>
          <ul>
            <li>You must keep pricing and stock quantities up to date.</li>
            <li>Repeated cancellations due to stock issues may result in penalties or account action.</li>
            <li>You are responsible for applicable taxes (GST) and invoicing if required for your business.</li>
          </ul>

          <h3>5) Order Fulfillment & Shipping</h3>
          <ul>
            <li>You must pack products safely to prevent damage, leakage, or contamination.</li>
            <li>You must fulfill orders within the stated timelines and cooperate with delivery coordination.</li>
            <li>
              For live plants: use best-practice packing (ventilation, moisture control) appropriate to the plant type and season.
            </li>
          </ul>

          <h3>6) Replacement, Returns & Quality Issues</h3>
          <ul>
            <li>
              The Platform’s replacement window (currently shown as 3 days in the app) may apply. You must cooperate in resolving
              legitimate replacement claims.
            </li>
            <li>
              If a replacement/refund is legally required, you must follow the Platform instructions and applicable consumer laws.
            </li>
          </ul>

          <h3>7) Prohibited Items & Conduct</h3>
          <ul>
            <li>Do not list illegal, restricted, hazardous, or prohibited items.</li>
            <li>Do not manipulate ratings/reviews, engage in fake orders, or attempt to bypass Platform processes.</li>
            <li>Do not share buyer personal data outside order fulfillment needs.</li>
          </ul>

          <h3>8) Payments & Payouts</h3>
          <ul>
            <li>Customer payments may be collected through COD or online payment gateways (e.g., Razorpay).</li>
            <li>
              Seller payouts/settlements (if enabled in your deployment) may be subject to verification, deductions, or holds for
              cancellations, disputes, replacements, or fraud checks.
            </li>
          </ul>

          <h3>9) Suspension & Termination</h3>
          <p>
            GrowGreen may suspend or terminate seller access for policy violations, high cancellation rates, counterfeit/unsafe
            goods, non-compliance, fraud risk, or legal requirements.
          </p>

          <h3>10) Indemnity</h3>
          <p>
            You agree to indemnify and hold GrowGreen harmless against claims arising from your products, listings, legal
            non-compliance, IP infringement, or misconduct.
          </p>

          <h3>11) Governing Law & Disputes (India)</h3>
          <p>
            These Seller Terms are governed by Indian law. Disputes will be subject to the courts having jurisdiction where
            GrowGreen operates, unless otherwise required by law.
          </p>

          <hr />
          <p className="text-xs text-white/60">
            Note: This Seller Terms page is a template for your project and should be reviewed by a qualified legal professional,
            especially for regulated agricultural products and GST/consumer compliance.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

