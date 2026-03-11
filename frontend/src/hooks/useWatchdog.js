import { useEffect, useState } from 'react';
import { logSessionPenalty } from '../services/api';

export const useWatchdog = (userId) => {
    const [violationCount, setViolationCount] = useState(0);

    useEffect(() => {
        const handleVisibilityChange = async () => {
            if (document.hidden) {
                console.warn("Proctoring Alert: Tab switched!");
                setViolationCount((prev) => prev + 1);
                try {
                    const data = await logSessionPenalty({ user_id: userId, violation_type: 'tab_switch' });
                    console.log("Penalty logged. New Theta:", data.new_ability_score);
                } catch (error) {
                    console.error("Failed to log penalty:", error);
                }
            }
        };
        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
    }, [userId]);

    return { violationCount };
};