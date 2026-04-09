import Link from 'next/link'

export default function SolutionsPage() {
  return (
    <div className="min-h-screen">
      <div className="container-custom section-padding-lg text-center">
        <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-700 bg-clip-text text-transparent mb-6">
          AI Solutions Hub
        </h1>
        <p className="text-xl text-slate-500 leading-relaxed mb-8 max-w-3xl mx-auto">
          Discover comprehensive AI solutions designed to revolutionize your business operations and drive unprecedented growth.
        </p>
        <Link href="/solutions/overview" className="btn-primary">
          Explore All Solutions
        </Link>
      </div>
    </div>
  )
}