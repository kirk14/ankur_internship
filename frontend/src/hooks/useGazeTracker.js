import { useEffect, useState, useRef } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as faceLandmarksDetection from '@tensorflow-models/face-landmarks-detection';
import { logSessionPenalty } from '../services/api'; // Import added here

export const useGazeTracker = (userId) => {
    const [gazeViolations, setGazeViolations] = useState(0);
    const [isTracking, setIsTracking] = useState(false);
    const videoRef = useRef(null);
    const detectorRef = useRef(null);
    const lastLoggedRef = useRef(0);
    const streamRef = useRef(null);

    useEffect(() => {
        let isMounted = true;
        let animationFrameId;

        const initializeTracker = async () => {
            await tf.ready();
            const model = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;
            detectorRef.current = await faceLandmarksDetection.createDetector(model, {
                runtime: 'tfjs', refineLandmarks: true
            });

            if (navigator.mediaDevices.getUserMedia) {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                streamRef.current = stream;
                if (videoRef.current) videoRef.current.srcObject = stream;
            }
            if (!isMounted) return;
            setIsTracking(true);
            detectGaze();
        };

        const detectGaze = async () => {
            if (videoRef.current && !videoRef.current.srcObject && streamRef.current) {
                videoRef.current.srcObject = streamRef.current;
            }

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

                        if (Math.abs(horizontalOffset) > 30) {
                            handleViolation("gaze_diversion");
                        }
                    }
                } else {
                    handleViolation("absence_detected");
                }
            }
            if (isMounted) {
                animationFrameId = requestAnimationFrame(detectGaze);
            }
        };

        const handleViolation = (type) => {
            const now = Date.now();
            if (now - lastLoggedRef.current > 5000) {
                setGazeViolations(v => v + 1);
                logPenalty(type);
                lastLoggedRef.current = now;
            }
        };

        // Issue 3 Fixed: Using centralized API
        const logPenalty = async (type) => {
            try {
                await logSessionPenalty({ user_id: userId, violation_type: type });
            } catch (e) { console.error("Penalty failed:", e); }
        };

        initializeTracker();
        const currentVideoRef = videoRef.current;
        return () => {
            isMounted = false;
            cancelAnimationFrame(animationFrameId);
            if (currentVideoRef?.srcObject) {
                currentVideoRef.srcObject.getTracks().forEach(t => t.stop());
            }
        };
    }, [userId]);

    return { videoRef, gazeViolations, isTracking };
};