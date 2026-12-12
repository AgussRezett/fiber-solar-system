export const CAMERA_MODE = {
  FREE: 'FREE',
  ORBIT: 'ORBIT',
  TRANSITION: 'TRANSITION',
} as const;

export type CameraMode = (typeof CAMERA_MODE)[keyof typeof CAMERA_MODE];
