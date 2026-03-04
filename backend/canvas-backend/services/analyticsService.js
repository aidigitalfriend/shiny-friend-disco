// Analytics Service - Consolidates: analytics.ts, usageCredits.ts
import fs from 'fs';

class AnalyticsService {
    constructor() {
        this.events = [];
        this.sessions = new Map();
        this.userMetrics = new Map();
        this.usageCredits = new Map();
    }

    // Event tracking
    async trackEvent(userId, eventName, eventData = {}) {
        try {
            const event = {
                id: `event_${Date.now()}`,
                userId,
                eventName,
                eventData,
                timestamp: new Date(),
                sessionId: eventData.sessionId
            };
            this.events.push(event);
            return event;
        } catch (error) {
            throw new Error(`Failed to track event: ${error.message}`);
        }
    }

    async trackPageView(userId, page, metadata = {}) {
        try {
            return this.trackEvent(userId, 'page_view', {
                page,
                ...metadata
            });
        } catch (error) {
            throw new Error(`Failed to track page view: ${error.message}`);
        }
    }

    async trackFeatureUsage(userId, featureName, usage = {}) {
        try {
            return this.trackEvent(userId, 'feature_usage', {
                featureName,
                ...usage
            });
        } catch (error) {
            throw new Error(`Failed to track feature usage: ${error.message}`);
        }
    }

    async trackError(userId, errorName, errorData = {}) {
        try {
            return this.trackEvent(userId, 'error', {
                errorName,
                ...errorData
            });
        } catch (error) {
            throw new Error(`Failed to track error: ${error.message}`);
        }
    }

    // Session management
    async startSession(userId, sessionData = {}) {
        try {
            const sessionId = `session_${Date.now()}`;
            const session = {
                sessionId,
                userId,
                startedAt: new Date(),
                events: [],
                metadata: sessionData
            };
            this.sessions.set(sessionId, session);
            return session;
        } catch (error) {
            throw new Error(`Failed to start session: ${error.message}`);
        }
    }

    async endSession(sessionId) {
        try {
            const session = this.sessions.get(sessionId);
            if (!session) throw new Error('Session not found');
            session.endedAt = new Date();
            session.duration = session.endedAt - session.startedAt;
            return session;
        } catch (error) {
            throw new Error(`Failed to end session: ${error.message}`);
        }
    }

    async getSession(sessionId) {
        try {
            const session = this.sessions.get(sessionId);
            if (!session) throw new Error('Session not found');
            return session;
        } catch (error) {
            throw new Error(`Failed to get session: ${error.message}`);
        }
    }

    // User metrics
    async getUserMetrics(userId) {
        try {
            if (!this.userMetrics.has(userId)) {
                this.userMetrics.set(userId, {
                    userId,
                    totalEvents: 0,
                    totalSessions: 0,
                    totalTimeSpent: 0,
                    createdAt: new Date()
                });
            }
            return this.userMetrics.get(userId);
        } catch (error) {
            throw new Error(`Failed to get user metrics: ${error.message}`);
        }
    }

    async getAnalyticsReport(startDate, endDate, filters = {}) {
        try {
            const filtered = this.events.filter(e => {
                const eventTime = new Date(e.timestamp);
                return eventTime >= startDate && eventTime <= endDate;
            });

            return {
                period: { startDate, endDate },
                totalEvents: filtered.length,
                totalUsers: new Set(filtered.map(e => e.userId)).size,
                topEvents: this.getTopEvents(filtered, 10),
                filters
            };
        } catch (error) {
            throw new Error(`Failed to get analytics report: ${error.message}`);
        }
    }

    getTopEvents(events, limit = 10) {
        const eventCounts = {};
        events.forEach(e => {
            eventCounts[e.eventName] = (eventCounts[e.eventName] || 0) + 1;
        });

        return Object.entries(eventCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit)
            .map(([name, count]) => ({ name, count }));
    }

    // Usage credits
    async getUserCredits(userId) {
        try {
            if (!this.usageCredits.has(userId)) {
                this.usageCredits.set(userId, {
                    userId,
                    totalCredits: 1000,
                    usedCredits: 0,
                    remainingCredits: 1000,
                    plan: 'free',
                    lastUpdated: new Date()
                });
            }
            return this.usageCredits.get(userId);
        } catch (error) {
            throw new Error(`Failed to get user credits: ${error.message}`);
        }
    }

    async deductCredits(userId, amount, service = 'general') {
        try {
            const credits = await this.getUserCredits(userId);
            if (credits.remainingCredits < amount) {
                throw new Error('Insufficient credits');
            }

            credits.usedCredits += amount;
            credits.remainingCredits -= amount;
            credits.lastUpdated = new Date();

            await this.trackEvent(userId, 'credits_deducted', {
                amount,
                service,
                remainingCredits: credits.remainingCredits
            });

            return credits;
        } catch (error) {
            throw new Error(`Failed to deduct credits: ${error.message}`);
        }
    }

    async addCredits(userId, amount, reason = 'manual') {
        try {
            const credits = await this.getUserCredits(userId);
            credits.totalCredits += amount;
            credits.remainingCredits += amount;
            credits.lastUpdated = new Date();

            await this.trackEvent(userId, 'credits_added', {
                amount,
                reason,
                totalCredits: credits.totalCredits
            });

            return credits;
        } catch (error) {
            throw new Error(`Failed to add credits: ${error.message}`);
        }
    }

    async resetCredits(userId) {
        try {
            const credits = this.usageCredits.get(userId);
            if (credits) {
                credits.usedCredits = 0;
                credits.remainingCredits = credits.totalCredits;
                credits.lastUpdated = new Date();
            }
            return credits;
        } catch (error) {
            throw new Error(`Failed to reset credits: ${error.message}`);
        }
    }

    // Usage statistics
    async getUsageStatistics(userId, timeframe = '7d') {
        try {
            return {
                userId,
                timeframe,
                creditsUsed: 0,
                requestCount: 0,
                topFeatures: [],
                averageDailyUsage: 0
            };
        } catch (error) {
            throw new Error(`Failed to get usage statistics: ${error.message}`);
        }
    }
}

export default new AnalyticsService();
