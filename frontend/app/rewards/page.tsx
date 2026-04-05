'use client'

import React, { useState } from 'react'
import { Trophy, Star, Gift, Zap, Users, Calendar, MessageSquare, Share2, Crown, Award, TrendingUp, CheckCircle, Key } from 'lucide-react'
import Link from 'next/link'

interface Reward {
  id: string
  title: string
  description: string
  points: number
  icon: React.ElementType
  color: string
  category: 'subscription' | 'activity' | 'social' | 'milestone'
}

interface Level {
  name: string
  minPoints: number
  maxPoints: number
  color: string
  benefits: string[]
  icon: React.ElementType
}

interface AgentReward {
  id: string
  name: string
  subscriptionPoints: { daily: number; weekly: number; monthly: number }
  category: string
  image: string
}

export default function RewardsCenterPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'rewards' | 'agents' | 'leaderboard'>('overview')
  const userPoints = 2450

  const levels: Level[] = [
    { name: 'Bronze', minPoints: 0, maxPoints: 999, color: 'from-amber-500 to-amber-600', benefits: ['5% bonus points', 'Access to basic agents', 'Weekly rewards'], icon: Award },
    { name: 'Silver', minPoints: 1000, maxPoints: 2499, color: 'from-neural-400 to-neural-500', benefits: ['10% bonus points', 'Access to premium agents', 'Daily rewards', 'Priority support'], icon: Award },
    { name: 'Gold', minPoints: 2500, maxPoints: 4999, color: 'from-yellow-400 to-yellow-500', benefits: ['15% bonus points', 'Access to all agents', 'Daily rewards', 'Priority support', 'Exclusive features'], icon: Crown },
    { name: 'Platinum', minPoints: 5000, maxPoints: 9999, color: 'from-purple-400 to-purple-500', benefits: ['25% bonus points', 'Unlimited agent access', 'Daily rewards', 'VIP support', 'Exclusive features', 'Early access'], icon: Crown },
    { name: 'Diamond', minPoints: 10000, maxPoints: Infinity, color: 'from-brand-400 to-brand-600', benefits: ['50% bonus points', 'Lifetime access', 'Daily rewards', 'VIP support', 'All features', 'Early access', 'Custom agents'], icon: Crown },
  ]

  const rewards: Reward[] = [
    { id: '1', title: 'Daily Login', description: 'Login to your account every day', points: 50, icon: Calendar, color: 'from-blue-500 to-cyan-500', category: 'activity' },
    { id: '2', title: 'Subscribe to Agent', description: 'Subscribe to any agent for the first time', points: 200, icon: Star, color: 'from-purple-500 to-pink-500', category: 'subscription' },
    { id: '3', title: 'Send 10 Messages', description: 'Send 10 messages to any agent', points: 100, icon: MessageSquare, color: 'from-green-500 to-emerald-500', category: 'activity' },
    { id: '4', title: 'Refer a Friend', description: 'Invite friends and earn when they join', points: 500, icon: Share2, color: 'from-orange-500 to-red-500', category: 'social' },
    { id: '5', title: 'Weekly Streak', description: 'Login 7 days in a row', points: 300, icon: Zap, color: 'from-indigo-500 to-purple-500', category: 'activity' },
    { id: '6', title: 'Monthly Streak', description: 'Login 30 days in a row', points: 1000, icon: Trophy, color: 'from-yellow-500 to-orange-500', category: 'milestone' },
    { id: '7', title: 'Complete Profile', description: 'Fill out your profile 100%', points: 150, icon: Users, color: 'from-teal-500 to-green-500', category: 'activity' },
    { id: '8', title: 'Premium Subscription', description: 'Subscribe to any premium agent', points: 400, icon: Crown, color: 'from-rose-500 to-pink-500', category: 'subscription' },
  ]

  const agentRewards: AgentReward[] = [
    { id: '1', name: 'Einstein AI', subscriptionPoints: { daily: 100, weekly: 600, monthly: 2000 }, category: 'Education', image: '\u{1F9E0}' },
    { id: '2', name: 'Doctor Network', subscriptionPoints: { daily: 120, weekly: 700, monthly: 2400 }, category: 'Healthcare', image: '\u2695\uFE0F' },
    { id: '3', name: 'Tech Wizard', subscriptionPoints: { daily: 100, weekly: 600, monthly: 2000 }, category: 'Technology', image: '\u{1F9D9}\u200D\u2642\uFE0F' },
    { id: '4', name: 'Fitness Guru', subscriptionPoints: { daily: 80, weekly: 500, monthly: 1600 }, category: 'Health & Fitness', image: '\u{1F4AA}' },
    { id: '5', name: 'Travel Buddy', subscriptionPoints: { daily: 90, weekly: 550, monthly: 1800 }, category: 'Travel', image: '\u2708\uFE0F' },
    { id: '6', name: 'Chef Biew', subscriptionPoints: { daily: 80, weekly: 500, monthly: 1600 }, category: 'Food & Cooking', image: '\u{1F468}\u200D\u{1F373}' },
    { id: '7', name: 'Comedy King', subscriptionPoints: { daily: 70, weekly: 450, monthly: 1400 }, category: 'Entertainment', image: '\u{1F3AD}' },
    { id: '8', name: 'Bishop Burger', subscriptionPoints: { daily: 110, weekly: 650, monthly: 2200 }, category: 'Business', image: '\u{1F4CA}' },
  ]

  const getCurrentLevel = () => levels.find(l => userPoints >= l.minPoints && userPoints <= l.maxPoints) || levels[0]
  const getNextLevel = () => {
    const idx = levels.findIndex(l => l.name === getCurrentLevel().name)
    return idx < levels.length - 1 ? levels[idx + 1] : null
  }
  const getProgress = () => {
    const cur = getCurrentLevel()
    const next = getNextLevel()
    if (!next) return 100
    return Math.min(((userPoints - cur.minPoints) / (next.minPoints - cur.minPoints)) * 100, 100)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section - matching tools/security brand style */}
      <section className="section-padding bg-gradient-to-r from-brand-600 to-accent-600 text-slate-900 dark:text-white">
        <div className="container-custom text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-300 dark:bg-white/20 mb-6">
            <Trophy className="w-8 h-8 text-slate-900 dark:text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Rewards Center</h1>
          <p className="text-xl opacity-90 max-w-3xl mx-auto">
            Earn points, unlock rewards, and level up your AI Agent experience
          </p>
          {/* Coming Soon Banner */}
          <div className="bg-white/15 backdrop-blur-sm border border-white/25 rounded-xl p-4 max-w-xl mx-auto mt-6">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Gift className="w-5 h-5 text-yellow-300" />
              <span className="text-lg font-bold text-yellow-300">Coming Soon!</span>
              <Gift className="w-5 h-5 text-yellow-300" />
            </div>
            <p className="text-sm text-slate-900 dark:text-white/90">
              We&apos;re building an amazing rewards experience for you.
            </p>
          </div>
        </div>
      </section>

      <div className="container-custom section-padding">
        {/* Quick Stats */}
        <div className="max-w-4xl mx-auto mb-12">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-neural-100">
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center p-4 bg-brand-50 rounded-lg">
                <div className="text-2xl font-bold text-brand-600">{userPoints.toLocaleString()}</div>
                <div className="text-xs text-neural-600">Total Points</div>
              </div>
              <div className="text-center p-4 bg-yellow-50 rounded-lg">
                <div className="text-2xl font-bold text-yellow-600">{getCurrentLevel().name}</div>
                <div className="text-xs text-neural-600">Current Level</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{getNextLevel() ? (getNextLevel()!.minPoints - userPoints).toLocaleString() : '0'}</div>
                <div className="text-xs text-neural-600">Points to Next</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{Math.round(getProgress())}%</div>
                <div className="text-xs text-neural-600">Progress</div>
              </div>
            </div>
            {/* Progress bar */}
            {getNextLevel() && (
              <div className="mt-4">
                <div className="bg-neural-100 rounded-full h-3 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-brand-500 to-accent-500 rounded-full transition-all duration-500" style={{ width: `${getProgress()}%` }}></div>
                </div>
                <div className="flex justify-between mt-1 text-xs text-neural-500">
                  <span>{getCurrentLevel().name}</span>
                  <span>{getNextLevel()?.name}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-3 justify-center mb-10">
          {([
            { id: 'overview' as const, label: 'Overview', Icon: Trophy },
            { id: 'rewards' as const, label: 'Earn Rewards', Icon: Gift },
            { id: 'agents' as const, label: 'Agent Subscriptions', Icon: Star },
            { id: 'leaderboard' as const, label: 'Leaderboard', Icon: Award },
          ]).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-brand-600 to-accent-500 text-slate-900 dark:text-white shadow-lg shadow-brand-500/25'
                  : 'bg-white text-neural-600 hover:bg-neural-50 hover:text-neural-900 border border-neural-100'
              }`}
            >
              <tab.Icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div>
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              {/* Levels */}
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
                    <Crown className="w-5 h-5 text-slate-900 dark:text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-neural-800">Membership Levels</h2>
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-sm font-medium rounded-full">
                    {levels.length} tiers
                  </span>
                </div>
                <div className="space-y-4">
                  {levels.map((level) => {
                    const isCurrent = level.name === getCurrentLevel().name
                    return (
                      <div key={level.name} className={`rounded-2xl p-5 border transition-all duration-300 ${isCurrent ? 'bg-gradient-to-r ' + level.color + ' border-white/30 text-slate-900 dark:text-white shadow-lg' : 'bg-white border-neural-100 hover:shadow-md hover:border-brand-200'}`}>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isCurrent ? 'bg-slate-300 dark:bg-white/20' : 'bg-gradient-to-br ' + level.color}`}>
                              <level.icon className="w-5 h-5 text-slate-900 dark:text-white" />
                            </div>
                            <div>
                              <h3 className={`text-lg font-bold ${isCurrent ? 'text-slate-900 dark:text-white' : 'text-neural-800'}`}>{level.name}</h3>
                              <p className={`text-xs ${isCurrent ? 'text-slate-900 dark:text-white/80' : 'text-neural-500'}`}>
                                {level.minPoints.toLocaleString()} &ndash; {level.maxPoints === Infinity ? '\u221E' : level.maxPoints.toLocaleString()} pts
                              </p>
                            </div>
                          </div>
                          {isCurrent && <CheckCircle className="w-6 h-6 text-green-300" />}
                        </div>
                        <div className="space-y-1">
                          {level.benefits.map((b, i) => (
                            <div key={i} className={`flex items-center gap-2 text-sm ${isCurrent ? 'text-slate-900 dark:text-white/90' : 'text-neural-600'}`}>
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

              {/* Quick Actions + Redeem */}
              <div className="space-y-8">
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-slate-900 dark:text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-neural-800">Quick Actions</h2>
                  </div>
                  <div className="space-y-3">
                    {rewards.slice(0, 4).map((reward) => (
                      <div key={reward.id} className="group flex items-center justify-between p-4 bg-white rounded-2xl border border-neural-100 hover:shadow-lg hover:border-brand-200 transition-all duration-300">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${reward.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                            <reward.icon className="w-5 h-5 text-slate-900 dark:text-white" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-neural-800 group-hover:text-brand-600 transition-colors">{reward.title}</h3>
                            <p className="text-xs text-neural-500">{reward.description}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-brand-600">+{reward.points}</div>
                          <div className="text-[10px] text-neural-500">points</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Redeem */}
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                      <Gift className="w-5 h-5 text-slate-900 dark:text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-neural-800">Redeem Points</h2>
                  </div>
                  <div className="space-y-3">
                    {[
                      { name: '1 Day Agent Access', cost: '1,000' },
                      { name: '1 Week Agent Access', cost: '5,000' },
                      { name: '1 Month Premium', cost: '15,000' },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-neural-100 hover:shadow-md hover:border-brand-200 transition-all duration-300">
                        <span className="text-sm font-semibold text-neural-800">{item.name}</span>
                        <span className="text-sm font-bold text-brand-600">{item.cost} pts</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Earn Rewards Tab */}
        {activeTab === 'rewards' && (
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                <Gift className="w-5 h-5 text-slate-900 dark:text-white" />
              </div>
              <h2 className="text-2xl font-bold text-neural-800">Earn Points Every Day</h2>
              <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-medium rounded-full">
                {rewards.length} ways
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {rewards.map((reward) => (
                <div key={reward.id} className="group bg-white rounded-2xl p-6 shadow-sm border border-neural-100 hover:shadow-lg hover:border-brand-200 transition-all duration-300">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${reward.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                    <reward.icon className="w-6 h-6 text-slate-900 dark:text-white" />
                  </div>
                  <h3 className="text-lg font-bold text-neural-800 mb-1 group-hover:text-brand-600 transition-colors">{reward.title}</h3>
                  <p className="text-sm text-neural-600 leading-relaxed mb-4">{reward.description}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs px-3 py-1 rounded-full ${
                      reward.category === 'subscription' ? 'bg-brand-50 text-brand-700' :
                      reward.category === 'activity' ? 'bg-blue-50 text-blue-700' :
                      reward.category === 'social' ? 'bg-green-50 text-green-700' :
                      'bg-yellow-50 text-yellow-700'
                    }`}>
                      {reward.category.charAt(0).toUpperCase() + reward.category.slice(1)}
                    </span>
                    <span className="text-lg font-bold text-brand-600">+{reward.points}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Agent Subscriptions Tab */}
        {activeTab === 'agents' && (
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Star className="w-5 h-5 text-slate-900 dark:text-white" />
              </div>
              <h2 className="text-2xl font-bold text-neural-800">Agent Subscription Rewards</h2>
              <span className="px-3 py-1 bg-purple-100 text-purple-700 text-sm font-medium rounded-full">
                {agentRewards.length} agents
              </span>
            </div>
            <p className="text-neural-600 text-sm mb-6 ml-[52px]">
              Subscribe to your favorite agents and earn points! Longer subscriptions = more points.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {agentRewards.map((agent) => (
                <div key={agent.id} className="group bg-white rounded-2xl p-6 shadow-sm border border-neural-100 hover:shadow-lg hover:border-brand-200 transition-all duration-300">
                  <div className="text-center mb-4">
                    <div className="text-5xl mb-3">{agent.image}</div>
                    <h3 className="text-lg font-bold text-neural-800 group-hover:text-brand-600 transition-colors">{agent.name}</h3>
                    <span className="text-xs text-brand-600 font-medium">{agent.category}</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-neural-100">
                      <span className="text-neural-600 text-xs">Daily</span>
                      <span className="text-brand-600 font-bold text-sm">+{agent.subscriptionPoints.daily} pts</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-neural-100">
                      <span className="text-neural-600 text-xs">Weekly</span>
                      <span className="text-brand-600 font-bold text-sm">+{agent.subscriptionPoints.weekly} pts</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-brand-50 rounded-xl border border-brand-100">
                      <span className="text-neural-800 text-xs font-semibold flex items-center gap-1">Monthly <Crown className="w-3 h-3 text-yellow-500" /></span>
                      <span className="text-brand-600 font-bold text-sm">+{agent.subscriptionPoints.monthly} pts</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Leaderboard Tab */}
        {activeTab === 'leaderboard' && (
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                <Award className="w-5 h-5 text-slate-900 dark:text-white" />
              </div>
              <h2 className="text-2xl font-bold text-neural-800">Top Performers</h2>
            </div>
            <div className="max-w-3xl space-y-3">
              {[
                { rank: 1, name: 'Alex Johnson', points: 15420, level: 'Diamond' },
                { rank: 2, name: 'Sarah Chen', points: 12850, level: 'Diamond' },
                { rank: 3, name: 'Michael Kim', points: 10200, level: 'Diamond' },
                { rank: 4, name: 'Emma Davis', points: 8750, level: 'Platinum' },
                { rank: 5, name: 'You', points: userPoints, level: getCurrentLevel().name },
                { rank: 6, name: 'James Wilson', points: 2100, level: 'Silver' },
                { rank: 7, name: 'Lisa Brown', points: 1850, level: 'Silver' },
                { rank: 8, name: 'David Lee', points: 1620, level: 'Silver' },
              ].map((user) => (
                <div
                  key={user.rank}
                  className={`flex items-center justify-between p-4 rounded-2xl transition-all duration-300 ${
                    user.name === 'You'
                      ? 'bg-brand-50 border-2 border-brand-300 shadow-md'
                      : 'bg-white border border-neural-100 hover:shadow-md hover:border-brand-200'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold ${
                      user.rank === 1 ? 'bg-gradient-to-br from-yellow-400 to-yellow-500 text-slate-900 dark:text-white' :
                      user.rank === 2 ? 'bg-gradient-to-br from-neural-300 to-neural-400 text-slate-900 dark:text-white' :
                      user.rank === 3 ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-slate-900 dark:text-white' :
                      'bg-neural-100 text-neural-600'
                    }`}>
                      {user.rank <= 3 ? ['\u{1F947}', '\u{1F948}', '\u{1F949}'][user.rank - 1] : user.rank}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-neural-800">{user.name}</span>
                        {user.name === 'You' && (
                          <span className="text-[10px] bg-brand-600 text-slate-900 dark:text-white px-2 py-0.5 rounded-full">You</span>
                        )}
                      </div>
                      <div className="text-xs text-neural-500">{user.level} Member</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-brand-600">{user.points.toLocaleString()}</div>
                    <div className="text-[10px] text-neural-500">points</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom CTA */}
        <div className="max-w-4xl mx-auto mt-16">
          <div className="bg-gradient-to-r from-brand-600 to-accent-500 rounded-2xl p-8 md:p-12 text-center text-slate-900 dark:text-white">
            <h2 className="text-3xl font-bold mb-4">Start Earning Rewards Today</h2>
            <p className="text-lg opacity-90 mb-8">
              Subscribe to your favorite AI agents and start collecting points toward amazing rewards.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="https://onelastai.co/agents" className="btn-primary bg-white text-brand-600 hover:bg-neural-50">
                Explore AI Agents
              </Link>
              <Link href="https://demo.onelastai.co" className="btn-primary border-2 border-white bg-transparent hover:bg-white hover:text-brand-600">
                Try AI Studio
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
