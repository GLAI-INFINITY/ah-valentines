import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="min-h-[calc(100vh-200px)] flex flex-col items-center justify-center px-4 text-center">
      {/* Hero Section */}
      <section className="max-w-3xl mx-auto mb-16 animate-fade-in">
        <div className="inline-flex items-center gap-2 bg-valentine-100 dark:bg-valentine-900/50 text-valentine-700 dark:text-valentine-300 px-4 py-2 rounded-full text-sm font-medium mb-8 animate-slide-up">
          <span className="text-2xl animate-heart-beat">♡</span>
          <span>Valentine's Anonymous Matching Event</span>
        </div>

        <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-valentine-900 dark:text-valentine-100 leading-tight mb-6 animate-slide-up" style={{ animationDelay: '100ms' }}>
          Find your <span className="text-valentine-600 dark:text-valentine-400">anonymous</span> Valentine
        </h1>

        <p className="text-lg md:text-xl text-valentine-600 dark:text-valentine-400 mb-10 max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: '200ms' }}>
          Join our anonymous matching event. Get randomly paired, chat safely, and reveal identities only when you both agree. No pressure, just connections.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: '300ms' }}>
          <Link to="/register" className="btn btn-primary text-lg px-8 py-3 w-full sm:w-auto">
            Join the Event
          </Link>
          <Link to="/login" className="btn btn-outline text-lg px-8 py-3 w-full sm:w-auto">
            Already Registered
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="w-full max-w-5xl px-4 animate-fade-in" style={{ animationDelay: '400ms' }}>
        <div className="grid md:grid-cols-3 gap-6">
          {/* Feature 1 */}
          <div className="card p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-valentine-100 dark:bg-valentine-900 text-valentine-600 dark:text-valentine-400 mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-valentine-900 dark:text-valentine-100 mb-2">Anonymous Profiles</h3>
            <p className="text-valentine-600 dark:text-valentine-400">
              Create a profile with a username and interests. Your real identity stays hidden until you both choose to reveal.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="card p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-valentine-100 dark:bg-valentine-900 text-valentine-600 dark:text-valentine-400 mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-valentine-900 dark:text-valentine-100 mb-2">Random Matching</h3>
            <p className="text-valentine-600 dark:text-valentine-400">
              Get randomly paired with another participant. No swiping, no algorithms - just serendipity.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="card p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-valentine-100 dark:bg-valentine-900 text-valentine-600 dark:text-valentine-400 mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-valentine-900 dark:text-valentine-100 mb-2">Safe & Consensual</h3>
            <p className="text-valentine-600 dark:text-valentine-400">
              Chat requests require acceptance. Identity reveal needs mutual consent. Block, report, or end conversations anytime.
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="w-full max-w-5xl px-4 mt-16 animate-fade-in" style={{ animationDelay: '500ms' }}>
        <h2 className="text-3xl font-display font-bold text-valentine-900 dark:text-valentine-100 text-center mb-12">How it works</h2>
        <div className="grid md:grid-cols-4 gap-6">
          {[
            { step: 1, title: 'Register', desc: 'Create your anonymous profile with username and interests' },
            { step: 2, title: 'Get Matched', desc: 'Admins run random matching - you\'ll be paired with someone' },
            { step: 3, title: 'Request Chat', desc: 'Send a chat request to your match - they can accept or decline' },
            { step: 4, title: 'Connect', desc: 'Chat privately, then mutually agree to reveal identities' },
          ].map((item) => (
            <div key={item.step} className="relative card p-6 text-center">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-valentine-600 text-white flex items-center justify-center text-2xl font-bold">
                {item.step}
              </div>
              <div className="pt-4">
                <h3 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100 mb-2">{item.title}</h3>
                <p className="text-valentine-600 dark:text-valentine-400 text-sm">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="w-full max-w-xl mx-auto px-4 mt-16 text-center animate-fade-in" style={{ animationDelay: '600ms' }}>
        <div className="card p-8 bg-valentine-600 dark:bg-valentine-700 text-white">
          <h2 className="text-2xl md:text-3xl font-display font-bold mb-4">Ready to find your Valentine?</h2>
          <p className="text-valentine-100 mb-6">Registration opens soon. Join thousands of participants looking for meaningful connections.</p>
          <Link to="/register" className="btn bg-white text-valentine-600 hover:bg-valentine-50 text-lg px-8 py-3">
            Get Started
          </Link>
        </div>
      </section>
    </div>
  );
}