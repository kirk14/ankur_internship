import { useEffect, useState, useRef } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as faceLandmarksDetection from '@tensorflow-models/face-landmarks-detection';

export const useGazeTracker = (userId) => {
    const [gazeViolations, setGazeViolations] = useState(0);
    const [isTracking, setIsTracking] = useState(false);
    const videoRef = useRef(null);
    const detectorRef = useRef(null);
    const lastLoggedRef = useRef(0); // Ref to track cooldown across renders

    useEffect(() => {
        let animationFrameId;

        const initializeTracker = async () => {
            await tf.ready();
            const model = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;
            detectorRef.current = await faceLandmarksDetection.createDetector(model, {
                runtime: 'tfjs', refineLandmarks: true
            });

            if (navigator.mediaDevices.getUserMedia) {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoRef.current) videoRef.current.srcObject = stream;
            }
            setIsTracking(true);
            detectGaze();
        };

        const detectGaze = async () => {
            if (videoRef.current && detectorRef.current && videoRef.current.readyState === 4) {
                const faces = await detectorRef.current.estimateFaces(videoRef.current);

                if (faces.length > 0) {
                    const keypoints = faces[0].keypoints;
                    const nose = keypoints.find(k => k.name === 'noseTip');
                    const leftEye = keypoints.find(k => k.name === 'leftEye');
                    const rightEye = keypoints.find(k => k.name === 'rightEye');

                    if (nose && leftEye && rightEye) {
                        const eyeCenter = (leftEye.x + rightEye.x) / 2;
                        const horizontalOffset = nose.x - eyeCenter;

                        // Threshold set to 30 for better tolerance
                        if (Math.abs(horizontalOffset) > 30) {
                            handleViolation("gaze_diversion");
                        }
                    }
                } else {
                    handleViolation("absence_detected");
                }
            }
            animationFrameId = requestAnimationFrame(detectGaze);
        };

        const handleViolation = (type) => {
            const now = Date.now();
            if (now - lastLoggedRef.current > 5000) { // 5-second cooldown
                setGazeViolations(v => v + 1);
                logPenalty(type);
                lastLoggedRef.current = now;
            }
        };

        const logPenalty = async (type) => {
            try {
                await fetch('http://localhost:8000/session/penalty', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ user_id: userId, violation_type: type })
                });
            } catch (e) { console.error("Penalty failed:", e); }
        };

        initializeTracker();
        return () => {
            cancelAnimationFrame(animationFrameId);
            if (videoRef.current?.srcObject) {
                videoRef.current.srcObject.getTracks().forEach(t => t.stop());
            }
        };
    }, [userId]);

    return { videoRef, gazeViolations, isTracking };
};