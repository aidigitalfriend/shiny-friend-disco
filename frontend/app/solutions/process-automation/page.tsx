import Link from 'next/link'

export default function ProcessAutomation() {
  return (
    <div className="min-h-screen">
      <div className="container-custom section-padding-lg">
        <div className="text-center max-w-4xl mx-auto mb-16">
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-700 bg-clip-text text-transparent mb-6">
            Process Automation
          </h1>
          <p className="text-xl text-slate-500 leading-relaxed mb-8">
            Automate complex business processes with intelligent AI workflows that adapt, 
            learn, and optimize over time to maximize efficiency and reduce manual work.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="https://onelastai.co/agents" className="btn-primary">
              Try Automation Agents
            </Link>
            <Link href="/resources/tutorials" className="btn-secondary">
              View Tutorials
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-white/80 text-center">
            <div className="text-4xl mb-4">🔄</div>
            <h3 className="text-xl font-bold text-slate-700 mb-3">Workflow Designer</h3>
            <p className="text-slate-500">Visual drag-and-drop interface for creating complex automation workflows</p>
          </div>
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-white/80 text-center">
            <div className="text-4xl mb-4">⚡</div>
            <h3 className="text-xl font-bold text-slate-700 mb-3">Smart Triggers</h3>
            <p className="text-slate-500">AI-powered triggers that adapt to changing business conditions</p>
          </div>
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-white/80 text-center">
            <div className="text-4xl mb-4">📈</div>
            <h3 className="text-xl font-bold text-slate-700 mb-3">Process Analytics</h3>
            <p className="text-slate-500">Real-time insights into process performance and optimization opportunities</p>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <Link href="/solutions/overview" className="text-blue-600 hover:text-blue-700 font-medium">
            ← Back to All Solutions
          </Link>
        </div>
      </div>
    </div>
  )
}