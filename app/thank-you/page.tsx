import Link from "next/link";

export default function ThankYou() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-white text-center">
      <div className="text-6xl mb-6">🎉</div>
      <h1 className="text-3xl font-bold text-gray-900 mb-3">You&apos;re signed up!</h1>
      <p className="text-gray-500 text-lg mb-8 max-w-xs">
        You&apos;ll get a text each morning with your review reminder. Complete 5 reviews, upload your screenshots, and earn <strong className="text-green-600">$5</strong>.
      </p>

      <div className="bg-green-50 border border-green-200 rounded-2xl px-6 py-5 max-w-xs w-full mb-8 text-left">
        <h2 className="font-semibold text-green-800 mb-3">What happens next:</h2>
        <ol className="flex flex-col gap-2 text-sm text-green-700">
          <li>1. Watch for a daily text reminder from us</li>
          <li>2. Visit the site and grab your 5 review links</li>
          <li>3. Post your reviews on Google</li>
          <li>4. Come back and upload your screenshots</li>
          <li>5. Get paid $5!</li>
        </ol>
      </div>

      <Link
        href="/portal"
        className="w-full max-w-xs bg-green-600 text-white text-lg font-bold py-4 rounded-2xl text-center block active:scale-95 transition-all"
      >
        Go to My Dashboard
      </Link>
    </div>
  );
}
