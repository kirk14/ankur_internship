// frontend/src/hooks/useWatchdog.js
import { useEffect, useState } from 'react';

export const useWatchdog = (userId) => {
    const [violationCount, setViolationCount] = useState(0);

    useEffect(() => {
        const handleVisibilityChange = async () => {
            if (document.hidden) {
                console.warn("Proctoring Alert: Tab switched or minimized!");
                setViolationCount((prev) => prev + 1);

                // Send penalty request to your FastAPI backend
                try {
                    const response = await fetch('http://localhost:8000/session/penalty', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            user_id: userId,
                            violation_type: 'tab_switch'
                        })
                    });

                    if (response.ok) {
                        const data = await response.json();
                        console.log("Penalty logged. New Theta:", data.new_ability_score);
                    }
                } catch (error) {
                    console.error("Failed to log penalty:", error);
                }
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [userId]);

    return { violationCount };
};