'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Code2, Copy, Check } from 'lucide-react'

function highlight(text:string, regex:RegExp){
  if(!regex) return text
  const g = regex.global ? regex : new RegExp(regex.source, regex.flags + 'g')
  let lastIndex = 0
  const parts: JSX.Element[] = []
  let m: RegExpExecArray | null
  while((m = g.exec(text))){
    const index = m.index
    const match = m[0]
    if(index>lastIndex){ parts.push(<span key={lastIndex}>{text.slice(lastIndex,index)}</span>) }
    parts.push(<mark key={index} className="bg-yellow-500/30 text-yellow-200 rounded px-1">{match}</mark>)
    lastIndex = index + match.length
  }
  if(lastIndex < text.length){ parts.push(<span key={lastIndex+':end'}>{text.slice(lastIndex)}</span>) }
  return <>{parts}</>
}

export default function RegexTesterPage(){
  const [pattern, setPattern] = useState('foo.*bar')
  const [flags, setFlags] = useState({ g:true, i:true, m:false, s:false, u:true })
  const [text, setText] = useState('foo 123 bar\nFoo BAR baz\nfoobar')

  const regex = useMemo(()=>{
    try{ return new RegExp(pattern, Object.entries(flags).filter(([k,v])=>v).map(([k])=>k).join('')) }catch{return null}
  }, [pattern, flags])

  const matches = useMemo(()=>{
    if(!regex) return [] as RegExpMatchArray[]
    const g = regex.global ? regex : new RegExp(regex.source, regex.flags + 'g')
    const list: RegExpMatchArray[] = []
    let m: RegExpExecArray | null
    while( (m = g.exec(text)) ) { list.push(m as any) }
    return list
  }, [regex, text])

  const [copied, setCopied] = useState(false)
  const copy = async ()=> { await navigator.clipboard.writeText(matches.map(m=>m[0]).join('\n')); setCopied(true); setTimeout(()=>setCopied(false), 1200) }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f8f6fb 0%, #f0ecf5 50%, #f8f6fb 100%)' }}>
      <header className="relative py-14 md:py-20 overflow-hidden rounded-b-[2rem]" style={{ background: 'linear-gradient(135deg, #ede5f3 0%, #ddd5eb 25%, #d0c5e0 50%, #e0d9ed 75%, #ede8f5 100%)' }}>
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -left-20 w-72 h-72 bg-violet-300/30 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-400/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-fuchsia-300/20 rounded-full blur-3xl" />
          <div className="absolute top-10 right-1/4 w-64 h-64 bg-indigo-300/20 rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-1/4 w-56 h-56 bg-violet-200/25 rounded-full blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-white/5 to-transparent" />
        </div>
        <div className="container-custom relative z-10 py-6">
          <Link href="/tools" className="text-purple-600 hover:text-purple-500">← Back to Tools</Link>
          <div className="mt-3 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-lg"><Code2 className="w-6 h-6 text-white"/></div>
            <div>
              <h1 className="text-2xl font-bold font-black bg-gradient-to-r from-slate-800 via-purple-800 to-indigo-700 bg-clip-text text-transparent">Regex Tester</h1>
              <p className="text-slate-500">Test and debug regular expressions with live matches, groups, and replace preview</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container-custom py-8">
        <div className="bg-white/40 backdrop-blur-lg rounded-2xl border border-white/60 shadow-lg p-4 mb-4 flex items-center gap-3 flex-wrap">
          <input className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent" value={pattern} onChange={(e)=>setPattern(e.target.value)} placeholder="Pattern e.g. foo(.*)bar"/>
          {(['g','i','m','s','u'] as const).map(f => (
            <label key={f} className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={(flags as any)[f]} onChange={(e)=>setFlags({...flags, [f]: e.target.checked})}/> {f}</label>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white/40 backdrop-blur-lg rounded-2xl border border-white/60 shadow-lg p-4">
            <h2 className="font-semibold text-gray-900 mb-2">Test Text</h2>
            <textarea className="w-full h-72 font-mono text-sm bg-white border border-gray-300 rounded-lg p-3 text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent" value={text} onChange={(e)=>setText(e.target.value)} />
          </div>
          <div className="space-y-4">
            <div className="bg-white/40 backdrop-blur-lg rounded-2xl border border-white/60 shadow-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-semibold text-gray-900">Matches ({matches.length})</h2>
                <button className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors flex items-center disabled:opacity-50" disabled={!matches.length} onClick={copy}>{copied ? <Check className="w-4 h-4 mr-1"/> : <Copy className="w-4 h-4 mr-1"/>}Copy</button>
              </div>
              <div className="prose max-w-none">
                <pre className="whitespace-pre-wrap break-words bg-gray-50 rounded-lg p-3 text-gray-900">{regex ? highlight(text, regex) : text}</pre>
              </div>
            </div>
            <div className="bg-white/40 backdrop-blur-lg rounded-2xl border border-white/60 shadow-lg p-4">
              <h2 className="font-semibold text-gray-900 mb-2">Groups</h2>
              {!matches.length ? <div className="text-gray-500 text-sm">No groups</div> : (
                <div className="space-y-2">
                  {matches.map((m, idx)=> (
                    <div key={idx} className="bg-gray-50 border border-gray-200 rounded p-2 text-sm font-mono overflow-auto">
                      {Array.from(m).map((g,i)=> (
                        <div key={i} className="text-gray-900"><span className="text-blue-600">${'{'}{i}{'}'}</span>: {g ?? '—'}</div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
