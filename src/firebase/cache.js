/**
 * Local Cache Service for O(1) lookups with 10,000+ registrations
 * Uses Map/Set data structures for instant verification
 * Syncs with Firestore and works offline
 */

class RegistrationCache {
    constructor() {
        // Map for O(1) lookup: regNo -> {name, isActive}
        this.registrations = new Map();
        // Set for O(1) today's distribution check
        this.todayDistributions = new Set();
        // Track today's date for auto-reset
        this.currentDate = this.getTodayDate();
        // Status flags
        this.isInitialized = false;
        this.lastSync = null;
    }

    getTodayDate() {
        return new Date().toISOString().split('T')[0];
    }

    // Initialize cache from Firestore data
    initFromRegistrations(registrations) {
        this.registrations.clear();
        registrations.forEach(reg => {
            this.registrations.set(reg.regNo.toUpperCase(), {
                name: reg.name || '',
                isActive: reg.isActive
            });
        });
        this.isInitialized = true;
        this.lastSync = Date.now();
        console.log(`Cache initialized with ${this.registrations.size} registrations`);
    }

    // Update today's distributions
    updateTodayDistributions(distributions) {
        // Check if date changed (midnight reset)
        const today = this.getTodayDate();
        if (today !== this.currentDate) {
            this.todayDistributions.clear();
            this.currentDate = today;
        }

        this.todayDistributions.clear();
        distributions.forEach(dist => {
            this.todayDistributions.add(dist.regNo.toUpperCase());
        });
    }

    // O(1) check if registration exists
    hasRegistration(regNo) {
        return this.registrations.has(regNo.toUpperCase());
    }

    // O(1) get registration data
    getRegistration(regNo) {
        return this.registrations.get(regNo.toUpperCase());
    }

    // O(1) check if already collected today
    hasCollectedToday(regNo) {
        // Auto-reset at midnight
        const today = this.getTodayDate();
        if (today !== this.currentDate) {
            this.todayDistributions.clear();
            this.currentDate = today;
        }
        return this.todayDistributions.has(regNo.toUpperCase());
    }

    // O(1) verify eligibility (combines all checks)
    verifyEligibility(regNo) {
        const normalizedRegNo = regNo.toUpperCase();

        // Check 1: Does registration exist?
        if (!this.hasRegistration(normalizedRegNo)) {
            return {
                eligible: false,
                error: 'NOT_FOUND',
                message: 'Registration number not found in the system'
            };
        }

        // Check 2: Is registration active?
        const reg = this.getRegistration(normalizedRegNo);
        if (!reg.isActive) {
            return {
                eligible: false,
                error: 'DISABLED',
                message: 'This registration is currently disabled'
            };
        }

        // Check 3: Already collected today?
        if (this.hasCollectedToday(normalizedRegNo)) {
            return {
                eligible: false,
                error: 'ALREADY_COLLECTED',
                message: 'Item already collected for today'
            };
        }

        // All checks passed
        return {
            eligible: true,
            data: {
                regNo: normalizedRegNo,
                name: reg.name
            }
        };
    }

    // Mark as collected (optimistic update)
    markAsCollected(regNo) {
        this.todayDistributions.add(regNo.toUpperCase());
    }

    // Cache stats
    getStats() {
        return {
            registrationCount: this.registrations.size,
            todayCollectedCount: this.todayDistributions.size,
            isInitialized: this.isInitialized,
            lastSync: this.lastSync
        };
    }
}

// Singleton instance
export const registrationCache = new RegistrationCache();
