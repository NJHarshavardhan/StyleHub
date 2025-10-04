export default function TermsPage() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Terms of Service</h1>
      
      <div className="prose prose-gray max-w-none">
        <p className="text-gray-600 mb-6">
          Last updated: {new Date().toLocaleDateString()}
        </p>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">1. Acceptance of Terms</h2>
          <p className="text-gray-700 mb-4">
            By accessing and using StyleHub's website and services, you accept and agree to be bound by the terms and provision of this agreement.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">2. Products and Services</h2>
          <p className="text-gray-700 mb-4">
            StyleHub provides premium quality shirts and pants for both individual customers and businesses. All product descriptions, prices, and availability are subject to change without notice.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">3. Orders and Payment</h2>
          <p className="text-gray-700 mb-4">
            By placing an order, you agree to provide accurate and complete information. Payment is required at the time of purchase. We accept major credit cards and other payment methods as displayed during checkout.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibent text-gray-900 mb-4">4. Shipping and Returns</h2>
          <p className="text-gray-700 mb-4">
            We offer free shipping on orders over $100. Returns are accepted within 30 days of purchase in original condition. Please see our Returns Policy for detailed information.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">5. Privacy</h2>
          <p className="text-gray-700 mb-4">
            Your privacy is important to us. Please review our Privacy Policy to understand how we collect, use, and protect your information.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">6. Contact Information</h2>
          <p className="text-gray-700 mb-4">
            If you have any questions about these Terms of Service, please contact us at support@stylehub.com or +1 (555) 123-4567.
          </p>
        </section>
      </div>
    </div>
  )
}