import { Card, CardContent } from '../../components/ui/Card'

export default function BuyerTermsPage() {
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-4">
      <div>
        <div className="text-2xl font-semibold">Terms & Conditions (Buyers / Users)</div>
        <div className="mt-1 text-sm text-white/60">
          Last updated: {new Date().toISOString().slice(0, 10)} • GrowGreen (India)
        </div>
      </div>

      <Card>
        <CardContent className="prose prose-invert max-w-none pt-5 prose-headings:font-semibold prose-a:text-neon-cyan">
          <p>
            These Terms &amp; Conditions (“Terms”) govern your access to and use of the GrowGreen website/app (“Platform”).
            By browsing, registering, placing an order, or otherwise using the Platform, you agree to these Terms.
          </p>

          <h3>1) Eligibility</h3>
          <ul>
            <li>You must be able to form a legally binding contract under Indian law.</li>
            <li>If you use the Platform on behalf of a business, you confirm you are authorized to do so.</li>
          </ul>

          <h3>2) Accounts &amp; Security</h3>
          <ul>
            <li>You are responsible for maintaining the confidentiality of your login credentials.</li>
            <li>You must provide accurate details (phone/address) for delivery and order communication.</li>
            <li>We may suspend accounts that appear fraudulent, abusive, or in violation of these Terms.</li>
          </ul>

          <h3>3) Catalog Information</h3>
          <ul>
            <li>Product details, images, and descriptions are provided for general information and may vary.</li>
            <li>Plant/seed/agri products may have natural variation; images are illustrative.</li>
            <li>Availability and prices can change without notice.</li>
          </ul>

          <h3>4) Orders</h3>
          <ul>
            <li>
              Your order is an offer to purchase. We may accept, reject, or cancel orders (e.g., stock unavailability, pricing
              errors, suspected fraud, or delivery constraints).
            </li>
            <li>Order confirmation may be shown in your dashboard (if logged in).</li>
          </ul>

          <h3>5) Pricing &amp; Taxes</h3>
          <ul>
            <li>Prices are shown in INR unless stated otherwise.</li>
            <li>Applicable taxes/fees (if any) may be included or shown during checkout.</li>
          </ul>

          <h3>6) Payments (COD / Razorpay / UPI)</h3>
          <ul>
            <li>Cash on Delivery (COD) may be available for select locations/orders.</li>
            <li>
              Online payments are processed via third-party payment gateways (e.g., Razorpay) and are subject to their terms.
            </li>
            <li>We do not store full card details; payment processing is handled by the gateway.</li>
          </ul>

          <h3>7) Delivery, Replacement &amp; No Refund Policy (Demo)</h3>
          <ul>
            <li>Estimated delivery timelines are approximate and may vary by location and seller fulfillment.</li>
            <li>
              Replacement policy (as shown in the app): replacement requests may be raised within <b>3 days</b> of delivery.
            </li>
            <li>Refund policy (as shown in the app): <b>No refund</b>, unless required by applicable law.</li>
            <li>
              To request replacement, you may need to provide order details and clear photos/videos of the issue within the
              allowed window.
            </li>
          </ul>

          <h3>8) Prohibited Use</h3>
          <ul>
            <li>Do not misuse the Platform, attempt unauthorized access, or interfere with security features.</li>
            <li>Do not post unlawful, infringing, misleading, or harmful content.</li>
          </ul>

          <h3>9) Intellectual Property</h3>
          <p>
            The Platform, UI, logos, text, and software are owned by GrowGreen or its licensors. You may not copy, modify, or
            distribute them except as permitted by law.
          </p>

          <h3>10) Disclaimer &amp; Limitation of Liability</h3>
          <ul>
            <li>The Platform is provided “as is” and “as available”.</li>
            <li>
              To the maximum extent permitted under applicable law, GrowGreen will not be liable for indirect, incidental,
              special, or consequential damages.
            </li>
          </ul>

          <h3>11) Privacy</h3>
          <p>
            We collect and use information (e.g., name, phone, address, order details) to operate the Platform and deliver
            orders. A separate Privacy Policy can be added; until then, this section applies.
          </p>

          <h3>12) Termination</h3>
          <p>We may suspend or terminate access for violations, suspected fraud, or legal compliance reasons.</p>

          <h3>13) Governing Law &amp; Disputes (India)</h3>
          <p>
            These Terms are governed by the laws of India. Disputes will be subject to the courts having jurisdiction where
            GrowGreen operates, unless otherwise required by law.
          </p>

          <h3>14) Contact</h3>
          <p>
            For support, contact GrowGreen via the contact details displayed in the app/website admin settings (or your support
            email/phone once configured).
          </p>

          <hr />
          <p className="text-xs text-white/60">
            Note: This Terms page is a template for your project and should be reviewed by a qualified legal professional for
            your exact business, compliance, and policy needs.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

