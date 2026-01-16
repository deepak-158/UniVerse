import {
    collection,
    doc,
    setDoc,
    getDoc,
    getDocs,
    updateDoc,
    query,
    where,
    orderBy,
    onSnapshot,
    writeBatch,
    Timestamp,
    limit,
    startAfter
} from 'firebase/firestore';
import { db } from './config';
import { registrationCache } from './cache';

// ==================== REGISTRATION FUNCTIONS ====================

export const addRegistration = async (regNo, name = '') => {
    try {
        const regRef = doc(db, 'registrations', regNo.toUpperCase());
        const existing = await getDoc(regRef);

        if (existing.exists()) {
            return { success: false, error: 'Registration number already exists' };
        }

        await setDoc(regRef, {
            regNo: regNo.toUpperCase(),
            name: name,
            isActive: true,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now()
        });

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const bulkAddRegistrations = async (registrations) => {
    try {
        const batch = writeBatch(db);
        let added = 0;
        let skipped = 0;

        for (const reg of registrations) {
            const regNo = typeof reg === 'string' ? reg.trim().toUpperCase() : reg.regNo.trim().toUpperCase();
            const name = typeof reg === 'string' ? '' : (reg.name || '');

            if (!regNo) continue;

            const regRef = doc(db, 'registrations', regNo);
            const existing = await getDoc(regRef);

            if (existing.exists()) {
                skipped++;
                continue;
            }

            batch.set(regRef, {
                regNo: regNo,
                name: name,
                isActive: true,
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
            });
            added++;
        }

        await batch.commit();
        return { success: true, added, skipped };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const updateRegistration = async (regNo, updates) => {
    try {
        const regRef = doc(db, 'registrations', regNo.toUpperCase());
        await updateDoc(regRef, {
            ...updates,
            updatedAt: Timestamp.now()
        });
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const toggleRegistrationStatus = async (regNo, isActive) => {
    return updateRegistration(regNo, { isActive });
};

export const getRegistration = async (regNo) => {
    try {
        const regRef = doc(db, 'registrations', regNo.toUpperCase());
        const docSnap = await getDoc(regRef);

        if (docSnap.exists()) {
            return { success: true, data: docSnap.data() };
        }
        return { success: false, error: 'Registration not found' };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const subscribeToRegistrations = (callback) => {
    const q = query(collection(db, 'registrations'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
        const registrations = snapshot.docs.map(doc => doc.data());
        // Sync cache with Firestore data
        registrationCache.initFromRegistrations(registrations);
        callback(registrations);
    }, (error) => {
        console.error('Registration subscription error:', error);
        callback([]);
    });
};

// ==================== HELPER FUNCTIONS ====================

const getTodayDateString = () => {
    const today = new Date();
    return today.toISOString().split('T')[0]; // YYYY-MM-DD
};

// ==================== BULK OPERATIONS ====================

export const deleteAllRegistrations = async () => {
    try {
        const snapshot = await getDocs(collection(db, 'registrations'));
        const batch = writeBatch(db);

        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });

        await batch.commit();
        return { success: true, deleted: snapshot.size };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const resetTodayDistributions = async () => {
    try {
        const today = getTodayDateString();
        const q = query(
            collection(db, 'distributions'),
            where('date', '==', today)
        );

        const snapshot = await getDocs(q);
        const batch = writeBatch(db);

        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });

        await batch.commit();
        return { success: true, deleted: snapshot.size };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// ==================== DISTRIBUTION FUNCTIONS ====================

export const checkTodayDistribution = async (regNo) => {
    try {
        const today = getTodayDateString();
        const q = query(
            collection(db, 'distributions'),
            where('regNo', '==', regNo.toUpperCase()),
            where('date', '==', today)
        );

        const snapshot = await getDocs(q);
        return { success: true, alreadyCollected: !snapshot.empty };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const verifyAndDistribute = async (regNo, adminEmail) => {
    const normalizedRegNo = regNo.toUpperCase();

    // Use cache for O(1) verification if cache is initialized
    if (registrationCache.isInitialized) {
        const cacheResult = registrationCache.verifyEligibility(normalizedRegNo);

        if (!cacheResult.eligible) {
            return {
                success: false,
                error: cacheResult.error,
                message: cacheResult.message
            };
        }

        // OPTIMISTIC UPDATE: Mark as collected in cache FIRST (instant)
        registrationCache.markAsCollected(normalizedRegNo);

        // Fire-and-forget Firestore write (syncs when online)
        const today = getTodayDateString();
        const distributionRef = doc(collection(db, 'distributions'));

        // Don't await - let Firestore handle offline sync
        setDoc(distributionRef, {
            regNo: normalizedRegNo,
            name: cacheResult.data.name || '',
            date: today,
            timestamp: Timestamp.now(),
            distributedBy: adminEmail
        }).catch(error => {
            // Log error but don't block - data will sync when online
            console.warn('Distribution write pending (offline):', error.message);
        });

        // Return success immediately
        return {
            success: true,
            message: 'Distribution recorded successfully',
            data: cacheResult.data
        };
    }

    // Fallback to Firestore queries if cache not ready
    // Step 1: Check if registration exists
    const regResult = await getRegistration(normalizedRegNo);
    if (!regResult.success) {
        return {
            success: false,
            error: 'NOT_FOUND',
            message: 'Registration number not found in the system'
        };
    }

    // Step 2: Check if registration is active
    if (!regResult.data.isActive) {
        return {
            success: false,
            error: 'DISABLED',
            message: 'This registration is currently disabled'
        };
    }

    // Step 3: Check if already collected today
    const todayCheck = await checkTodayDistribution(normalizedRegNo);
    if (!todayCheck.success) {
        return { success: false, error: 'CHECK_FAILED', message: todayCheck.error };
    }

    if (todayCheck.alreadyCollected) {
        return {
            success: false,
            error: 'ALREADY_COLLECTED',
            message: 'Item already collected for today'
        };
    }

    // Step 4: Record the distribution
    try {
        const today = getTodayDateString();
        const distributionRef = doc(collection(db, 'distributions'));

        await setDoc(distributionRef, {
            regNo: normalizedRegNo,
            name: regResult.data.name || '',
            date: today,
            timestamp: Timestamp.now(),
            distributedBy: adminEmail
        });

        return {
            success: true,
            message: 'Distribution recorded successfully',
            data: {
                regNo: normalizedRegNo,
                name: regResult.data.name
            }
        };
    } catch (error) {
        return { success: false, error: 'RECORD_FAILED', message: error.message };
    }
};

export const subscribeTodayDistributions = (callback) => {
    const today = getTodayDateString();
    // Using only where clause to avoid needing composite index
    // Sorting will be done client-side
    const q = query(
        collection(db, 'distributions'),
        where('date', '==', today)
    );

    return onSnapshot(q, (snapshot) => {
        const distributions = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        // Sort by timestamp descending on client side
        distributions.sort((a, b) => {
            const timeA = a.timestamp?.toMillis?.() || 0;
            const timeB = b.timestamp?.toMillis?.() || 0;
            return timeB - timeA;
        });
        // Sync cache with today's distributions for O(1) lookups
        registrationCache.updateTodayDistributions(distributions);
        callback(distributions);
    }, (error) => {
        console.error('Error subscribing to distributions:', error);
        callback([]);
    });
};

export const getDistributionLogs = async (filters = {}) => {
    try {
        let q = collection(db, 'distributions');
        const constraints = [];

        if (filters.regNo) {
            constraints.push(where('regNo', '==', filters.regNo.toUpperCase()));
        }

        if (filters.date) {
            constraints.push(where('date', '==', filters.date));
        }

        if (filters.startDate && filters.endDate) {
            constraints.push(where('date', '>=', filters.startDate));
            constraints.push(where('date', '<=', filters.endDate));
        }

        constraints.push(orderBy('timestamp', 'desc'));

        if (filters.limit) {
            constraints.push(limit(filters.limit));
        }

        q = query(q, ...constraints);
        const snapshot = await getDocs(q);

        const logs = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        return { success: true, data: logs };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const getDistributionStats = async () => {
    try {
        const today = getTodayDateString();
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay())).toISOString().split('T')[0];

        // Get today's count
        const todayQuery = query(
            collection(db, 'distributions'),
            where('date', '==', today)
        );
        const todaySnapshot = await getDocs(todayQuery);

        // Get this month's count
        const monthQuery = query(
            collection(db, 'distributions'),
            where('date', '>=', startOfMonth)
        );
        const monthSnapshot = await getDocs(monthQuery);

        // Get total registrations
        const regSnapshot = await getDocs(collection(db, 'registrations'));
        const activeRegs = regSnapshot.docs.filter(doc => doc.data().isActive).length;

        return {
            success: true,
            data: {
                todayCount: todaySnapshot.size,
                monthCount: monthSnapshot.size,
                totalRegistrations: regSnapshot.size,
                activeRegistrations: activeRegs
            }
        };
    } catch (error) {
        return { success: false, error: error.message };
    }
};
