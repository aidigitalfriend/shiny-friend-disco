'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Trophy, Star, Gift, Zap, Users, Calendar, MessageSquare, Share2, Crown, Award, TrendingUp, CheckCircle, Copy, ExternalLink, Clock, ArrowRight, Sparkles, Target, FlaskConical, Wrench } from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'

interface PointProfile {
  userId: string
  totalPoints: number
  availablePoints: number
  lifetimePoints: number
  level: number
  levelName: string
  bonusPercent: number
  referralCode: string
  referredBy: string | null
  nextLevel: { name: string; pointsNeeded: number; minPoints: number } | null
  progress: number
  stats: { referralCount: number; subscriptionCount: number; redemptionCount: number }
  recentTransactions: Transaction[]
  levels: LevelInfo[]
}

interface Transaction {
  id: string
  type: string
  category: string
  points: number
  description: string
  createdAt: string
}

interface LevelInfo {
  name: string
  minPoints: number
  maxPoints: number
  bonus: number
  isCurrent: boolean
}

interface RewardItem {
  id: string
  name: string
  description: string
  category: string
  cost: number
  minLevel?: number
}

interface LeaderboardEntry {
  rank: number
  userId: string
  username: string
  avatar: string | null
  points: number
  level: number
  levelName: string
}

interface ReferralData {
  referralCode: string
  totalReferrals: number
  completedReferrals: number
  totalPointsEarned: number
  referrals: { id: string; status: string; pointsEarned: number; createdAt: string; completedAt: string | null }[]
}

const LEVEL_COLORS: Record<string, string> = {
  Bronze: 'from-amber-500 to-amber-600',
  Silver: 'from-gray-400 to-gray-500',
  Gold: 'from-yellow-400 to-yellow-500',
  Platinum: 'from-purple-400 to-purple-500',
  Diamond: 'from-cyan-400 to-blue-500',
}

const LEVEL_BENEFITS: Record<string, string[]> = {
  Bronze: ['5% bonus points', 'Access to basic agents', 'Weekly rewards'],
  Silver: ['10% bonus points', 'Access to premium agents', 'Daily rewards', 'Priority support'],
  Gold: ['15% bonus points', 'Access to all agents', 'Daily rewards', 'Priority support', 'Exclusive features'],
  Platinum: ['25% bonus points', 'Unlimited agent access', 'Daily rewards', 'VIP support', 'Exclusive features', 'Early access'],
  Diamond: ['50% bonus points', 'Lifetime access', 'Daily rewards', 'VIP support', 'All features', 'Early access', 'Custom agents'],
}

const EARNING_ACTIONS = [
  { action: 'signup', label: 'Sign Up', desc: 'Create your account', icon: Users, color: 'from-green-500 to-emerald-500' },
  { action: 'daily_login', label: 'Daily Login', desc: 'Log in every day', icon: Calendar, color: 'from-blue-500 to-cyan-500' },
  { action: 'message_sent', label: 'Send Message', desc: 'Chat with any agent', icon: MessageSquare, color: 'from-violet-500 to-purple-500' },
  { action: 'tool_usage', label: 'Use a Tool', desc: 'Use any platform tool', icon: Wrench, color: 'from-orange-500 to-red-500' },
  { action: 'lab_experiment', label: 'Lab Experiment', desc: 'Run an AI Lab experiment', icon: FlaskConical, color: 'from-teal-500 to-green-500' },
  { action: 'subscription_daily', label: 'Daily Plan', desc: 'Subscribe to any agent (daily)', icon: Star, color: 'from-purple-500 to-pink-500' },
  { action: 'subscription_weekly', label: 'Weekly Plan', desc: 'Subscribe to any agent (weekly)', icon: Star, color: 'from-indigo-500 to-purple-500' },
  { action: 'subscription_monthly', label: 'Monthly Plan', desc: 'Subscribe to any agent (monthly)', icon: Crown, color: 'from-yellow-500 to-orange-500' },
  { action: 'referral_signup', label: 'Refer a Friend', desc: 'Invite friends to earn big', icon: Share2, color: 'from-rose-500 to-pink-500' },
  { action: 'streak_7', label: '7-Day Streak', desc: 'Login 7 days in a row', icon: Zap, color: 'from-cyan-500 to-blue-500' },
  { action: 'streak_30', label: '30-Day Streak', desc: 'Login 30 days in a row', icon: Trophy, color: 'from-yellow-500 to-amber-500' },
  { action: 'all_agents_bonus', label: 'All Agents', desc: 'Subscribe to every agent', icon: Sparkles, color: 'from-pink-500 to-purple-500' },
]

export default function RewardsCenterPage() {
  const { state } = useAuth()
  const userId = state.user?.id

  const [activeTab, setActiveTab] = useState<'overview' | 'earn' | 'redeem' | 'referrals' | 'leaderboard'>('overview')
  const [profile, setProfile] = useState<PointProfile | null>(null)
  const [catalog, setCatalog] = useState<RewardItem[]>([])
  const [pointValues, setPointValues] = useState<Record<string, number>>({})
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [leaderboardPeriod, setLeaderboardPeriod] = useState('all')
  const [referralData, setReferralData] = useState<ReferralData | null>(null)
  const [loading, setLoading] = useState(true)
  const [redeemingId, setRedeemingId] = useState<string | null>(null)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }, [])

  // Load profile + catalog
  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const [catalogRes, pointValRes] = await Promise.all([
          fetch('/api/rewards/catalog').then(r => r.json()),
          fetch('/api/rewards/point-values').then(r => r.json()),
        ])
        if (catalogRes.success) setCatalog(catalogRes.data.rewards)
        if (pointValRes.success) setPointValues(pointValRes.data)

        if (userId) {
          const profileRes = await fetch(`/api/rewards/profile/${userId}`)
          const profileData = await profileRes.json()
          if (profileData.success) setProfile(profileData.data)
        }
      } catch (err) {
        console.error('Failed to load rewards data:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [userId])

  // Load leaderboard
  useEffect(() => {
    async function loadLeaderboard() {
      try {
        const res = await fetch(`/api/rewards/leaderboard?period=${leaderboardPeriod}`)
        const data = await res.json()
        if (data.success) setLeaderboard(data.data.leaderboard)
      } catch (err) {
        console.error('Failed to load leaderboard:', err)
      }
    }
    if (activeTab === 'leaderboard') loadLeaderboard()
  }, [activeTab, leaderboardPeriod])

  // Load referrals
  useEffect(() => {
    async function loadReferrals() {
      if (!userId) return
      try {
        const res = await fetch(`/api/rewards/referrals/${userId}`)
        const data = await res.json()
        if (data.success) setReferralData(data.data)
      } catch (err) {
        console.error('Failed to load referrals:', err)
      }
    }
    if (activeTab === 'referrals' && userId) loadReferrals()
  }, [activeTab, userId])

  // Redeem a reward
  const handleRedeem = async (rewardId: string) => {
    if (!userId) return showToast('Please sign in to redeem rewards', 'error')
    setRedeemingId(rewardId)
    try {
      const res = await fetch('/api/rewards/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, rewardId }),
      })
      const data = await res.json()
      if (data.success) {
        showToast(`Redeemed! Code: ${data.data.redemptionCode}`)
        // Refresh profile
        const profileRes = await fetch(`/api/rewards/profile/${userId}`)
        const profileData = await profileRes.json()
        if (profileData.success) setProfile(profileData.data)
      } else {
        showToast(data.error || 'Failed to redeem', 'error')
      }
    } catch {
      showToast('Failed to redeem reward', 'error')
    } finally {
      setRedeemingId(null)
    }
  }

  // Copy referral code
  const copyReferralCode = () => {
    const code = profile?.referralCode || referralData?.referralCode
    if (code) {
      navigator.clipboard.writeText(code)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    }
  }

  const currentLevel = profile?.levelName || 'Bronze'
  const currentLevelColor = LEVEL_COLORS[currentLevel] || LEVEL_COLORS.Bronze

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium ${
          toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {toast.message}
        </div>
      )}

      {/* Hero */}
      <section className="section-padding bg-gradient-to-r from-brand-600 to-accent-600 text-white">
        <div className="container-custom text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 mb-6">
            <Trophy className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Rewards Center</h1>
          <p className="text-xl opacity-90 max-w-3xl mx-auto">
            Earn points for everything you do — subscribe to agents, use tools, run experiments, refer friends, and more.
          </p>
        </div>
      </section>

      <div className="container-custom section-padding">
        {/* Auth gate */}
        {!state.isAuthenticated && !loading ? (
          <div className="max-w-lg mx-auto text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center mx-auto mb-6">
              <Trophy className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-neural-800 mb-3">Sign in to access Rewards</h2>
            <p className="text-neural-600 mb-6">Create an account or sign in to start earning points and unlocking rewards.</p>
            <Link href="/auth/signup" className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-brand-600 to-accent-500 text-white rounded-xl font-semibold hover:shadow-lg transition-all">
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <>
            {/* Quick Stats */}
            {profile && (
              <div className="max-w-4xl mx-auto mb-12">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-neural-100">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-brand-50 rounded-lg">
                      <div className="text-2xl font-bold text-brand-600">{profile.availablePoints.toLocaleString()}</div>
                      <div className="text-xs text-neural-600">Available Points</div>
                    </div>
                    <div className="text-center p-4 bg-yellow-50 rounded-lg">
                      <div className={`text-2xl font-bold bg-gradient-to-r ${currentLevelColor} bg-clip-text text-transparent`}>{currentLevel}</div>
                      <div className="text-xs text-neural-600">Level {profile.level}</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">{profile.nextLevel ? profile.nextLevel.pointsNeeded.toLocaleString() : '—'}</div>
                      <div className="text-xs text-neural-600">Points to {profile.nextLevel?.name || 'Max'}</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">{profile.lifetimePoints.toLocaleString()}</div>
                      <div className="text-xs text-neural-600">Lifetime Points</div>
                    </div>
                  </div>
                  {/* Progress bar */}
                  {profile.nextLevel && (
                    <div className="mt-4">
                      <div className="bg-neural-100 rounded-full h-3 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-brand-500 to-accent-500 rounded-full transition-all duration-500" style={{ width: `${profile.progress}%` }} />
                      </div>
                      <div className="flex justify-between mt-1 text-xs text-neural-500">
                        <span>{currentLevel}</span>
                        <span>{profile.nextLevel.name}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-3 justify-center mb-10">
              {([
                { id: 'overview' as const, label: 'Overview', Icon: Trophy },
                { id: 'earn' as const, label: 'Earn Points', Icon: TrendingUp },
                { id: 'redeem' as const, label: 'Redeem', Icon: Gift },
                { id: 'referrals' as const, label: 'Referrals', Icon: Share2 },
                { id: 'leaderboard' as const, label: 'Leaderboard', Icon: Award },
              ]).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-brand-600 to-accent-500 text-white shadow-lg shadow-brand-500/25'
                      : 'bg-white text-neural-600 hover:bg-neural-50 hover:text-neural-900 border border-neural-100'
                  }`}
                >
                  <tab.Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Loading state */}
            {loading && (
              <div className="text-center py-16">
                <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-neural-500">Loading rewards data...</p>
              </div>
            )}

            {/* OVERVIEW TAB */}
            {!loading && activeTab === 'overview' && (
              <div className="grid md:grid-cols-2 gap-8 mb-12">
                {/* Levels */}
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
                      <Crown className="w-5 h-5 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-neural-800">Membership Levels</h2>
                  </div>
                  <div className="space-y-4">
                    {Object.entries(LEVEL_COLORS).map(([name, color]) => {
                      const isCurrent = name === currentLevel
                      const info = profile?.levels?.find(l => l.name === name)
                      const benefits = LEVEL_BENEFITS[name] || []
                      return (
                        <div key={name} className={`rounded-2xl p-5 border transition-all duration-300 ${isCurrent ? `bg-gradient-to-r ${color} border-white/30 text-white shadow-lg` : 'bg-white border-neural-100 hover:shadow-md hover:border-brand-200'}`}>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isCurrent ? 'bg-white/20' : `bg-gradient-to-br ${color}`}`}>
                                <Crown className="w-5 h-5 text-white" />
                              </div>
                              <div>
                                <h3 className={`text-lg font-bold ${isCurrent ? 'text-white' : 'text-neural-800'}`}>{name}</h3>
                                <p className={`text-xs ${isCurrent ? 'text-white/80' : 'text-neural-500'}`}>
                                  {info ? `${info.minPoints.toLocaleString()} – ${info.maxPoints === Infinity ? '∞' : info.maxPoints.toLocaleString()}` : ''} pts
                                </p>
                              </div>
                            </div>
                            {isCurrent && <CheckCircle className="w-6 h-6 text-green-300" />}
                          </div>
                          <div className="space-y-1">
                            {benefits.map((b, i) => (
                              <div key={i} className={`flex items-center gap-2 text-sm ${isCurrent ? 'text-white/90' : 'text-neural-600'}`}>
                                <CheckCircle className={`w-3.5 h-3.5 flex-shrink-0 ${isCurrent ? 'text-green-300' : 'text-green-500'}`} />
                                {b}
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Recent Activity + Referral */}
                <div className="space-y-8">
                  {/* Referral Card */}
                  {profile && (
                    <div className="bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl p-6 text-white">
                      <div className="flex items-center gap-3 mb-4">
                        <Share2 className="w-6 h-6" />
                        <h3 className="text-lg font-bold">Share & Earn</h3>
                      </div>
                      <p className="text-sm text-white/80 mb-4">
                        Share your referral code with friends. You get <strong>{pointValues.referral_signup || 300} pts</strong> when they sign up, and they get <strong>{pointValues.referral_bonus || 200} pts</strong> too!
                      </p>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-white/20 backdrop-blur-sm rounded-xl px-4 py-3 font-mono text-lg font-bold tracking-wider">
                          {profile.referralCode}
                        </div>
                        <button
                          onClick={copyReferralCode}
                          className="px-4 py-3 bg-white/20 hover:bg-white/30 rounded-xl transition-all"
                          title="Copy code"
                        >
                          {copiedCode ? <CheckCircle className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                        </button>
                      </div>
                      {profile.stats.referralCount > 0 && (
                        <p className="text-sm text-white/70 mt-3">
                          {profile.stats.referralCount} friend{profile.stats.referralCount !== 1 ? 's' : ''} referred
                        </p>
                      )}
                    </div>
                  )}

                  {/* Recent Transactions */}
                  <div>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                        <Clock className="w-5 h-5 text-white" />
                      </div>
                      <h2 className="text-2xl font-bold text-neural-800">Recent Activity</h2>
                    </div>
                    <div className="space-y-2">
                      {profile?.recentTransactions && profile.recentTransactions.length > 0 ? (
                        profile.recentTransactions.slice(0, 8).map((tx) => (
                          <div key={tx.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-neural-100">
                            <div>
                              <p className="text-sm font-medium text-neural-800">{tx.description}</p>
                              <p className="text-xs text-neural-500">{new Date(tx.createdAt).toLocaleDateString()}</p>
                            </div>
                            <span className={`text-sm font-bold ${tx.points > 0 ? 'text-green-600' : 'text-red-500'}`}>
                              {tx.points > 0 ? '+' : ''}{tx.points}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-neural-500">
                          <Target className="w-8 h-8 mx-auto mb-2 opacity-40" />
                          <p className="text-sm">No activity yet. Start using the platform to earn points!</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* EARN POINTS TAB */}
            {!loading && activeTab === 'earn' && (
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-neural-800">Ways to Earn Points</h2>
                  <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-medium rounded-full">
                    {EARNING_ACTIONS.length} ways
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {EARNING_ACTIONS.map((ea) => (
                    <div key={ea.action} className="group bg-white rounded-2xl p-6 shadow-sm border border-neural-100 hover:shadow-lg hover:border-brand-200 transition-all duration-300">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${ea.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                        <ea.icon className="w-6 h-6 text-white" />
                      </div>
                      <h3 className="text-lg font-bold text-neural-800 mb-1 group-hover:text-brand-600 transition-colors">{ea.label}</h3>
                      <p className="text-sm text-neural-600 leading-relaxed mb-4">{ea.desc}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs px-3 py-1 rounded-full bg-brand-50 text-brand-700">
                          {ea.action.includes('subscription') ? 'Subscription' : ea.action.includes('referral') || ea.action.includes('streak') ? 'Bonus' : 'Activity'}
                        </span>
                        <span className="text-lg font-bold text-brand-600">+{(pointValues[ea.action] || 0).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* REDEEM TAB */}
            {!loading && activeTab === 'redeem' && (
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                    <Gift className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-neural-800">Redeem Your Points</h2>
                  {profile && (
                    <span className="px-3 py-1 bg-brand-50 text-brand-700 text-sm font-medium rounded-full">
                      {profile.availablePoints.toLocaleString()} pts available
                    </span>
                  )}
                </div>
                <p className="text-neural-600 text-sm mb-6 ml-[52px]">
                  Spend your earned points on discounts, extra tokens, premium access, and more.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {catalog.map((reward) => {
                    const canAfford = (profile?.availablePoints || 0) >= reward.cost
                    const meetsLevel = !reward.minLevel || (profile?.level || 1) >= reward.minLevel
                    const isRedeeming = redeemingId === reward.id

                    return (
                      <div key={reward.id} className="group bg-white rounded-2xl p-6 shadow-sm border border-neural-100 hover:shadow-lg hover:border-brand-200 transition-all duration-300">
                        <div className="flex items-start justify-between mb-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            reward.category === 'discount' ? 'bg-gradient-to-br from-green-500 to-emerald-500' :
                            reward.category === 'feature' ? 'bg-gradient-to-br from-blue-500 to-cyan-500' :
                            reward.category === 'exclusive' ? 'bg-gradient-to-br from-purple-500 to-pink-500' :
                            reward.category === 'access' ? 'bg-gradient-to-br from-orange-500 to-red-500' :
                            'bg-gradient-to-br from-yellow-500 to-orange-500'
                          }`}>
                            <Gift className="w-6 h-6 text-white" />
                          </div>
                          <span className="text-lg font-bold text-brand-600">{reward.cost.toLocaleString()} pts</span>
                        </div>
                        <h3 className="text-lg font-bold text-neural-800 mb-1">{reward.name}</h3>
                        <p className="text-sm text-neural-600 leading-relaxed mb-4">{reward.description}</p>
                        {reward.minLevel && (
                          <p className={`text-xs mb-3 ${meetsLevel ? 'text-green-600' : 'text-orange-600'}`}>
                            Requires Level {reward.minLevel}
                            {!meetsLevel && ` (you are Level ${profile?.level || 1})`}
                          </p>
                        )}
                        <button
                          onClick={() => handleRedeem(reward.id)}
                          disabled={!canAfford || !meetsLevel || isRedeeming || !userId}
                          className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
                            canAfford && meetsLevel
                              ? 'bg-gradient-to-r from-brand-600 to-accent-500 text-white hover:shadow-lg hover:shadow-brand-500/25'
                              : 'bg-neural-100 text-neural-400 cursor-not-allowed'
                          }`}
                        >
                          {isRedeeming ? 'Redeeming...' : canAfford && meetsLevel ? 'Redeem' : !canAfford ? 'Not enough points' : 'Level too low'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* REFERRALS TAB */}
            {!loading && activeTab === 'referrals' && (
              <div className="max-w-3xl mx-auto">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-500 flex items-center justify-center">
                    <Share2 className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-neural-800">Referral Program</h2>
                </div>

                {/* Referral Code Card */}
                <div className="bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl p-8 text-white mb-8">
                  <h3 className="text-xl font-bold mb-2">Your Referral Code</h3>
                  <p className="text-white/80 mb-6">
                    Share this code with friends. You earn <strong>{(pointValues.referral_signup || 300).toLocaleString()} pts</strong> per signup,
                    they get <strong>{(pointValues.referral_bonus || 200).toLocaleString()} pts</strong> welcome bonus.
                  </p>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex-1 bg-white/20 backdrop-blur-sm rounded-xl px-6 py-4 font-mono text-2xl font-bold tracking-widest text-center">
                      {profile?.referralCode || referralData?.referralCode || '—'}
                    </div>
                    <button
                      onClick={copyReferralCode}
                      className="px-5 py-4 bg-white/20 hover:bg-white/30 rounded-xl transition-all flex items-center gap-2"
                    >
                      {copiedCode ? <CheckCircle className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                      <span className="text-sm font-medium">{copiedCode ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>

                  {/* Share buttons */}
                  <div className="flex flex-wrap gap-3">
                    <a
                      href={`https://twitter.com/intent/tweet?text=Join%20me%20on%20One%20Last%20AI!%20Use%20my%20referral%20code%20${profile?.referralCode || ''}%20to%20get%20bonus%20points.%20https://onelastai.co`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-all flex items-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" /> Share on X
                    </a>
                    <a
                      href={`mailto:?subject=Join%20One%20Last%20AI&body=Hey!%20Try%20One%20Last%20AI%20and%20use%20my%20referral%20code%20${profile?.referralCode || ''}%20to%20get%20bonus%20points.%20https://onelastai.co`}
                      className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-all flex items-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" /> Email
                    </a>
                  </div>
                </div>

                {/* Referral Stats */}
                {referralData && (
                  <>
                    <div className="grid grid-cols-3 gap-4 mb-8">
                      <div className="bg-white rounded-2xl p-5 border border-neural-100 text-center">
                        <div className="text-2xl font-bold text-brand-600">{referralData.totalReferrals}</div>
                        <div className="text-xs text-neural-600">Total Referrals</div>
                      </div>
                      <div className="bg-white rounded-2xl p-5 border border-neural-100 text-center">
                        <div className="text-2xl font-bold text-green-600">{referralData.completedReferrals}</div>
                        <div className="text-xs text-neural-600">Completed</div>
                      </div>
                      <div className="bg-white rounded-2xl p-5 border border-neural-100 text-center">
                        <div className="text-2xl font-bold text-purple-600">{referralData.totalPointsEarned.toLocaleString()}</div>
                        <div className="text-xs text-neural-600">Points Earned</div>
                      </div>
                    </div>

                    {/* Referral History */}
                    {referralData.referrals.length > 0 && (
                      <div>
                        <h3 className="text-lg font-bold text-neural-800 mb-3">Referral History</h3>
                        <div className="space-y-2">
                          {referralData.referrals.map((ref) => (
                            <div key={ref.id} className="flex items-center justify-between p-4 bg-white rounded-xl border border-neural-100">
                              <div>
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                  ref.status === 'rewarded' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                                }`}>
                                  {ref.status}
                                </span>
                                <p className="text-xs text-neural-500 mt-1">{new Date(ref.createdAt).toLocaleDateString()}</p>
                              </div>
                              <span className="text-sm font-bold text-green-600">+{ref.pointsEarned}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* LEADERBOARD TAB */}
            {!loading && activeTab === 'leaderboard' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                      <Award className="w-5 h-5 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-neural-800">Top Performers</h2>
                  </div>
                  <div className="flex gap-2">
                    {(['all', 'monthly', 'weekly'] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => setLeaderboardPeriod(p)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          leaderboardPeriod === p
                            ? 'bg-brand-600 text-white'
                            : 'bg-white text-neural-600 border border-neural-100 hover:bg-neural-50'
                        }`}
                      >
                        {p === 'all' ? 'All Time' : p === 'monthly' ? 'Monthly' : 'Weekly'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="max-w-3xl space-y-3">
                  {leaderboard.length > 0 ? (
                    leaderboard.map((user) => {
                      const isYou = user.userId === userId
                      return (
                        <div
                          key={user.userId}
                          className={`flex items-center justify-between p-4 rounded-2xl transition-all duration-300 ${
                            isYou
                              ? 'bg-brand-50 border-2 border-brand-300 shadow-md'
                              : 'bg-white border border-neural-100 hover:shadow-md hover:border-brand-200'
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold ${
                              user.rank === 1 ? 'bg-gradient-to-br from-yellow-400 to-yellow-500 text-white' :
                              user.rank === 2 ? 'bg-gradient-to-br from-gray-300 to-gray-400 text-white' :
                              user.rank === 3 ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white' :
                              'bg-neural-100 text-neural-600'
                            }`}>
                              {user.rank <= 3 ? ['\u{1F947}', '\u{1F948}', '\u{1F949}'][user.rank - 1] : user.rank}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-neural-800">{user.username}</span>
                                {isYou && (
                                  <span className="text-[10px] bg-brand-600 text-white px-2 py-0.5 rounded-full">You</span>
                                )}
                              </div>
                              <div className="text-xs text-neural-500">{user.levelName} &middot; Level {user.level}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-brand-600">{user.points.toLocaleString()}</div>
                            <div className="text-[10px] text-neural-500">points</div>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className="text-center py-12 text-neural-500">
                      <Award className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p>No leaderboard data yet. Be the first to earn points!</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Bottom CTA */}
            <div className="max-w-4xl mx-auto mt-16">
              <div className="bg-gradient-to-r from-brand-600 to-accent-500 rounded-2xl p-8 md:p-12 text-center text-white">
                <h2 className="text-3xl font-bold mb-4">Start Earning Rewards Today</h2>
                <p className="text-lg opacity-90 mb-8">
                  Subscribe to agents, use tools, run experiments, and refer friends to earn points.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="https://onelastai.co/agents" className="btn-primary bg-white text-brand-600 hover:bg-neural-50">
                    Explore AI Agents
                  </Link>
                  <Link href="/tools" className="btn-primary border-2 border-white bg-transparent hover:bg-white hover:text-brand-600">
                    Browse Tools
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
